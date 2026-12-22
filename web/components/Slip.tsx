"use client";

import { useState } from "react";
import { plain, rupees } from "@/lib/format";
import type { Item, Preview } from "@/lib/types";
import type { SlipState } from "@/lib/useGenie";
import { OrderTracker } from "./OrderTracker";

type Props = {
  slip: SlipState;
  notice: string | null;
  busy: boolean;
  onSend: (message: string) => void;
  onQuantity: (dishId: string, quantity: number) => void;
  onCancel: (orderId: string) => void;
};

/** One piece of paper: the bill, your wishes checked, and the button. Later, the tracker. */
export function Slip({ slip, notice, busy, onSend, onQuantity, onCancel }: Props) {
  const { items, total } = slip.kind === "cart" ? slip.cart : slip.kind === "preview" ? slip.preview : slip.order;
  const name = slip.kind === "cart" ? slip.cart.restaurant?.name : slip.kind === "preview" ? slip.preview.restaurant_name : slip.order.restaurant_name;
  const address = slip.kind === "preview" ? slip.preview.delivery_address : slip.kind === "order" ? slip.order.delivery_address : null;

  return (
    <div className="drop-shadow-sm">
      <section aria-label="Your order" className="slip relative p-5">
        <h2 className="font-display text-xl font-bold">{name}</h2>
        {address && <p className="text-sm text-soft">To {address.locality}, {address.city}</p>}
        <ul className="mt-3 grid gap-3">
          {items.map((item) => (
            <BillLine key={item.dish_id} item={item} busy={busy}
              onQuantity={slip.kind === "order" ? undefined : onQuantity} />
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-dashed border-edge pt-3">
          Total <span className="font-display text-3xl font-bold">{rupees(total)}</span>
        </p>
        {notice && <p role="alert" className="mt-2 text-chilli">{notice}</p>}

        {slip.kind === "cart" && (
          <div className="mt-4 grid gap-2">
            {slip.cart.max_total && <p className="text-soft">Your limit for this order is {rupees(slip.cart.max_total)}.</p>}
            {slip.cart.problem && <p className="text-chilli">{slip.cart.problem}</p>}
            <button className="button-main" disabled={busy} onClick={() => onSend("Order what is in my cart")}>
              Review order
            </button>
          </div>
        )}
        {slip.kind === "preview" && (
          <>
            <Receipt checks={slip.preview.checks} minutes={slip.preview.eta_minutes} />
            {/* The key clears what was typed when a new preview arrives. */}
            <Confirm key={slip.preview.confirmation_id} preview={slip.preview} busy={busy} onSend={onSend} />
          </>
        )}
        {slip.kind === "order" && (
          <OrderTracker order={slip.order} justPlaced={slip.justPlaced} onCancel={onCancel} />
        )}
      </section>
    </div>
  );
}

const MARKS = { veg: ["Vegetarian", "border-leaf bg-leaf"], egg: ["Contains egg", "border-saffron bg-saffron"], nonveg: ["Not vegetarian", "border-chilli bg-chilli"] };

function BillLine({ item, busy, onQuantity }: { item: Item; busy: boolean; onQuantity?: Props["onQuantity"] }) {
  const [label, colour] = MARKS[item.veg_type];
  const [border, dot] = colour.split(" ");
  return (
    <li className="grid grid-cols-[16px_1fr_auto] gap-x-2.5 gap-y-1">
      <span role="img" aria-label={label} className={`mt-1.5 grid size-3.5 place-items-center border-[1.5px] ${border}`}>
        <span className={`size-1.5 rounded-full ${dot}`} />
      </span>
      <span>{!onQuantity && `${item.quantity} × `}{item.name}</span>
      <span>{rupees(item.line_total)}</span>
      {onQuantity && (
        <span className="col-start-2 flex items-center gap-1">
          <button className="size-11 rounded-lg border border-line hover:bg-sand" disabled={busy}
            aria-label={`One fewer ${item.name}`} onClick={() => onQuantity(item.dish_id, item.quantity - 1)}>−</button>
          <output className="w-8 text-center">{item.quantity}</output>
          <button className="size-11 rounded-lg border border-line hover:bg-sand" disabled={busy}
            aria-label={`One more ${item.name}`} onClick={() => onQuantity(item.dish_id, item.quantity + 1)}>+</button>
        </span>
      )}
    </li>
  );
}

/** The Constraint Receipt: each of your wishes, and whether this order meets it. */
function Receipt({ checks, minutes }: { checks: Preview["checks"]; minutes: number }) {
  return (
    <ul className="my-3 grid gap-1.5 text-[15px]">
      {checks.map((check) => (
        <li key={check.label} className="grid grid-cols-[18px_1fr] gap-x-1.5">
          <span role="img" aria-label={check.passed ? "Yes" : "Needs your OK"}
            className={`font-semibold ${check.passed ? "text-leaf" : "text-chilli"}`}>{check.passed ? "✓" : "!"}</span>
          {/* A met wish needs one line. One that needs your OK gets its reason in full. */}
          {check.passed ? (
            <span className="flex justify-between gap-3">
              {check.label}
              {check.detail.startsWith("Total ") && <span className="text-soft">{check.detail.slice(6)}</span>}
            </span>
          ) : (
            <span>{check.label}<span className="block text-sm text-soft">{check.detail}</span></span>
          )}
        </li>
      ))}
      <li className="mt-1 text-soft">Arrives in about {minutes} minutes</li>
    </ul>
  );
}

/** Every button here sends an ordinary chat message, so tapping and typing pass the same check. */
function Confirm({ preview, busy, onSend }: { preview: Preview; busy: boolean; onSend: Props["onSend"] }) {
  const [typed, setTyped] = useState("");
  const [accepted, setAccepted] = useState(false);
  const needsTotal = preview.acknowledgement_required.some((need) => need.startsWith("acknowledged_total"));
  const risky = preview.unverified_allergens.map(plain).join(", ");
  const totalMatches = typed.replace(/\D/g, "") === String(preview.total);
  const ready = (!needsTotal || totalMatches) && (!risky || accepted);

  function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const parts = [risky && "I accept the risk", needsTotal && String(preview.total)].filter(Boolean);
    onSend(parts.join(", ") || "Yes");
  }

  return (
    <form onSubmit={confirm} className="grid gap-3">
      {risky && (
        <label className="flex gap-3 text-[15px]">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)}
            className="mt-1 size-5 flex-none accent-ink" />
          I accept the risk. Genie can’t check for {risky}.
        </label>
      )}
      {needsTotal && (
        <label className="text-[15px]">
          Type the total to confirm
          <input value={typed} onChange={(event) => setTyped(event.target.value)} inputMode="numeric"
            autoComplete="off" placeholder="Total in rupees" className="field mt-1" />
        </label>
      )}
      <button className="button-main" disabled={busy || !ready}>Place order, {rupees(preview.total)}</button>
    </form>
  );
}
