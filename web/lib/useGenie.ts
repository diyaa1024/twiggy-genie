"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError, cancelOrder, chat, getCart, getOrder, getOrders, placeOrder, previewOrder, setQuantity,
  type CartOptions,
} from "./api";
import { loadChat, saveChat, withEvent, type ChatItem } from "./chatLog";
import { rupees } from "./format";
import type { Cart, ChatEvent, Item, Order, Preview } from "./types";

export type SlipState =
  | { kind: "cart"; cart: Cart }
  | { kind: "preview"; preview: Preview }
  | { kind: "order"; order: Order; justPlaced: boolean };

/** Why the server refused, and a button that fixes it when the person can allow it. */
export type Notice = { text: string; fix?: { label: string; run: () => void } };

const FINISHED = ["DELIVERED", "CANCELLED"];
export const isActive = (order: Order) => !FINISHED.includes(order.status);
const cartSlip = (cart: Cart): SlipState | null => (cart.items.length ? { kind: "cart", cart } : null);

/** The cart, the order and the chat, shared by every page. */
export function useGenie(onLoggedOut: () => void) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [slip, setSlip] = useState<SlipState | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [chatting, setChatting] = useState(false);
  const [saving, setSaving] = useState(false);
  const conversation = useRef<string | null>(null);

  const fail = useCallback(
    (problem: unknown, show: (message: string) => void) => {
      if (problem instanceof ApiError && problem.status === 401) onLoggedOut();
      else show(problem instanceof Error ? problem.message : "Something went wrong.");
    },
    [onLoggedOut],
  );

  // On opening the site, bring back the chat, an unfinished cart or an order on its way.
  useEffect(() => {
    Promise.all([getCart(), getOrders()])
      .then(([cart, orders]) => {
        const active = orders.find(isActive);
        setSlip(cartSlip(cart) ?? (active ? { kind: "order", order: active, justPlaced: false } : null));
        const saved = loadChat();
        if (saved) {
          conversation.current = saved.id;
          setItems(saved.items);
        }
      })
      .catch((problem) => fail(problem, (text) => setNotice({ text })));
  }, [fail]);

  useEffect(() => {
    if (conversation.current && !chatting) saveChat({ id: conversation.current, items });
  }, [items, chatting]);

  // The kitchen moves on by itself, so ask for the status every few seconds.
  const tracking = slip?.kind === "order" && isActive(slip.order) ? slip.order.order_id : null;
  useEffect(() => {
    if (!tracking) return;
    const timer = setInterval(async () => {
      const order = await getOrder(tracking).catch(() => null); // try again next time
      if (order) setSlip((now) => (now?.kind === "order" && now.order.order_id === tracking ? { ...now, order } : now));
    }, 5000);
    return () => clearInterval(timer);
  }, [tracking]);

  // --- Chat ---

  async function send(message: string) {
    if (chatting || !message.trim()) return;
    conversation.current ??= crypto.randomUUID();
    setChatting(true);
    setNotice(null);
    setItems((all) => [...all, { kind: "me", text: message.trim() }]);
    try {
      for await (const event of chat(conversation.current, message.trim())) {
        setItems((all) => withEvent(all, event));
        await updateSlip(event);
      }
    } catch (problem) {
      fail(problem, (text) => setItems((all) => [...all, { kind: "error", text }]));
    } finally {
      setChatting(false);
    }
  }

  async function updateSlip(event: ChatEvent) {
    if (event.type === "preview") setSlip({ kind: "preview", preview: event.preview });
    if (event.type === "order_placed") setSlip({ kind: "order", order: event.order, justPlaced: true });
    if (event.type === "tool_call_finished" && event.ok) {
      if (event.tool === "add_to_cart") setSlip(cartSlip(event.output as unknown as Cart));
      if (event.tool === "cancel_order")
        setSlip({ kind: "order", order: event.output as unknown as Order, justPlaced: false });
    }
    // Genie is not waiting for a yes, so an earlier preview may be out of date.
    if (event.type === "done" && !event.waiting_for_yes) {
      const cart = await getCart().catch(() => null);
      setSlip((now) => (now?.kind === "preview" ? cart && cartSlip(cart) : now));
    }
  }

  function newChat() {
    if (chatting) return;
    conversation.current = null;
    sessionStorage.clear();
    setItems([]);
  }

  // --- Cart and order buttons. They skip the model, but not the server's checks. ---

  async function save(action: () => Promise<void>, onRefused?: (problem: ApiError) => Notice | null) {
    setSaving(true);
    setNotice(null);
    try {
      await action();
    } catch (problem) {
      const special = problem instanceof ApiError ? onRefused?.(problem) : null;
      if (special) setNotice(special);
      else fail(problem, (text) => setNotice({ text }));
    } finally {
      setSaving(false);
    }
  }

  function changeQuantity(dishId: string, price: number, quantity: number, options?: CartOptions): Promise<void> {
    return save(
      async () => setSlip(cartSlip(await setQuantity(dishId, quantity, options))),
      ({ code, message }) => {
        const again = (extra: CartOptions) => () => void changeQuantity(dishId, price, quantity, { ...options, ...extra });
        if (code === "different_restaurant")
          return { text: message, fix: { label: "Empty it and start a new cart", run: again({ start_new_cart: true }) } };
        if (code === "over_budget") {
          const others = options?.start_new_cart ? [] : itemsIn(slip).filter((item) => item.dish_id !== dishId);
          const total = others.reduce((sum, item) => sum + item.line_total, 0) + quantity * price;
          return { text: message, fix: { label: `Raise my limit to ${rupees(total)}`, run: again({ max_total: total }) } };
        }
        return null;
      },
    );
  }

  function review(): Promise<void> {
    return save(async () => setSlip({ kind: "preview", preview: await previewOrder() }));
  }

  function place(preview: Preview, typedTotal: number | null, acceptedRisk: boolean): Promise<void> {
    return save(async () => {
      try {
        const order = await placeOrder(preview, typedTotal, acceptedRisk);
        setSlip({ kind: "order", order, justPlaced: true });
        if (conversation.current)
          setItems((all) => [...all, { kind: "genie", text: `Done! Your order from ${order.restaurant_name} is placed.` }]);
      } catch (problem) {
        // Too old, or something changed since. Show a fresh preview, and never reuse the old yes.
        if (!(problem instanceof ApiError) || problem.status !== 409) throw problem;
        setSlip({ kind: "preview", preview: await previewOrder() });
        setNotice({ text: `${problem.message} Please check the order again.` });
      }
    });
  }

  function cancel(orderId: string): Promise<void> {
    return save(async () => {
      const order = await cancelOrder(orderId);
      // The slip may be showing a new cart instead. Leave that alone.
      setSlip((now) => (now?.kind === "order" && now.order.order_id === orderId ? { kind: "order", order, justPlaced: false } : now));
    });
  }

  return { items, slip, notice, chatting, busy: chatting || saving, send, newChat, changeQuantity, review, place, cancel, clearNotice: () => setNotice(null) };
}

/** What is in the cart now. An order that was already placed is not a cart. */
export const itemsIn = (slip: SlipState | null): Item[] =>
  slip?.kind === "cart" ? slip.cart.items : slip?.kind === "preview" ? slip.preview.items : [];

export const totalOf = (slip: SlipState | null): number =>
  itemsIn(slip).reduce((sum, item) => sum + item.line_total, 0);
