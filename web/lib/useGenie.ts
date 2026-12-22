"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, cancelOrder, chat, getCart, getOrder, getOrders, setQuantity } from "./api";
import type { Cart, ChatEvent, Order, Preview, ToolOutput } from "./types";

export type Step = {
  id: number;
  tool: string;
  input: Record<string, unknown>;
  result?: { ok: boolean; output: ToolOutput; ms: number };
};

export type ChatItem =
  | { kind: "me" | "genie" | "error"; text: string }
  | { kind: "steps"; steps: Step[] };

export type SlipState =
  | { kind: "cart"; cart: Cart }
  | { kind: "preview"; preview: Preview }
  | { kind: "order"; order: Order; justPlaced: boolean };

const FINISHED = ["DELIVERED", "CANCELLED"];
const cartSlip = (cart: Cart): SlipState | null => (cart.items.length ? { kind: "cart", cart } : null);

/** Everything the chat page knows and can do. */
export function useGenie(onLoggedOut: () => void) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [slip, setSlip] = useState<SlipState | null>(null);
  const [notice, setNotice] = useState<string | null>(null); // a refusal shown on the slip
  const [busy, setBusy] = useState(false);
  const conversation = useRef<string | null>(null);

  const fail = useCallback(
    (problem: unknown, show: (message: string) => void) => {
      if (problem instanceof ApiError && problem.status === 401) onLoggedOut();
      else show(problem instanceof Error ? problem.message : "Something went wrong.");
    },
    [onLoggedOut],
  );

  // On opening the page, bring back an unfinished cart, or an order still on its way.
  useEffect(() => {
    Promise.all([getCart(), getOrders()])
      .then(([cart, orders]) => {
        const active = orders.find((order) => !FINISHED.includes(order.status));
        const found = cartSlip(cart) ?? (active && { kind: "order" as const, order: active, justPlaced: false });
        if (found) setSlip((current) => current ?? found);
      })
      .catch((problem) => fail(problem, setNotice));
  }, [fail]);

  // The kitchen moves on by itself, so ask for the status every few seconds.
  const tracking = slip?.kind === "order" && !FINISHED.includes(slip.order.status) ? slip.order.order_id : null;
  useEffect(() => {
    if (!tracking) return;
    const timer = setInterval(async () => {
      const order = await getOrder(tracking).catch(() => null); // try again next time
      if (order) setSlip((now) => (now?.kind === "order" && now.order.order_id === tracking ? { ...now, order } : now));
    }, 5000);
    return () => clearInterval(timer);
  }, [tracking]);

  async function send(message: string) {
    if (busy || !message.trim()) return;
    conversation.current ??= crypto.randomUUID();
    setBusy(true);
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
      setBusy(false);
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
    // Genie is no longer waiting for a yes, so take the "Place order" button away.
    if (event.type === "done" && !event.waiting_for_yes) {
      const cart = await getCart().catch(() => null);
      setSlip((now) => (now?.kind === "preview" ? cart && cartSlip(cart) : now));
    }
  }

  /** The + and − buttons change the cart directly. The server applies the same rules as in chat. */
  async function changeQuantity(dishId: string, quantity: number) {
    setNotice(null);
    try {
      setSlip(cartSlip(await setQuantity(dishId, quantity)));
    } catch (problem) {
      fail(problem, setNotice);
    }
  }

  async function cancel(orderId: string) {
    setNotice(null);
    try {
      setSlip({ kind: "order", order: await cancelOrder(orderId), justPlaced: false });
    } catch (problem) {
      fail(problem, setNotice);
    }
  }

  function startAgain() {
    if (busy) return;
    conversation.current = null;
    setItems([]);
    setNotice(null);
    setSlip((now) => (now?.kind === "order" ? null : now));
  }

  return { items, slip, notice, busy, send, changeQuantity, cancel, startAgain };
}

/** The chat with one more event in it. Text and steps join the bubble before them. */
function withEvent(items: ChatItem[], event: ChatEvent): ChatItem[] {
  const last = items.at(-1);
  if (event.type === "text") {
    return last?.kind === "genie"
      ? [...items.slice(0, -1), { ...last, text: last.text + event.text }]
      : [...items, { kind: "genie", text: event.text }];
  }
  if (event.type === "tool_call_started") {
    const step: Step = { id: event.id, tool: event.tool, input: event.input };
    return last?.kind === "steps"
      ? [...items.slice(0, -1), { ...last, steps: [...last.steps, step] }]
      : [...items, { kind: "steps", steps: [step] }];
  }
  if (event.type === "tool_call_finished" && last?.kind === "steps") {
    const result = { ok: event.ok, output: event.output, ms: event.duration_ms };
    const steps = last.steps.map((step) => (step.id === event.id ? { ...step, result } : step));
    return [...items.slice(0, -1), { ...last, steps }];
  }
  if (event.type === "error") return [...items, { kind: "error", text: event.message }];
  return items;
}
