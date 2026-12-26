"use client";

import { useState } from "react";
import { plain, rupees } from "@/lib/format";
import type { Item, Preview } from "@/lib/types";
import type { SlipState } from "@/lib/useGenie";
import { OrderTracker } from "./OrderTracker";
import { QuantityButtons } from "./QuantityButtons";
import { useSite } from "@/lib/site";
import { VegMark } from "./VegMark";

type Props = { slip: SlipState; onCancelled?: () => void };

/** One piece of paper: the bill, your wishes checked, and the button. Later, the tracker. */
export function Slip({ slip, onCancelled }: Props) {
  const { genie } = useSite();
  const { busy } = genie;
  const { items, total } = slip.kind === "cart" ? slip.cart : slip.kind === "preview" ? slip.preview : slip.order;
  const name = slip.kind === "cart" ? slip.cart.restaurant?.name : slip.kind === "preview" ? slip.preview.restaurant_name : slip.order.restaurant_name;
  const address = slip.kind === "preview" ? slip.preview.delivery_address : slip.kind === "order" ? slip.order.delivery_address : null;

  return (
    <div className="slip-shadow">
      <section aria-label="Your order" className="slip relative p-5">
        <h2 className="text-2xl font-extrabold">{name}</h2>
        {address && <p className="text-sm text-soft">To {address.locality}, {address.city}</p>}
        <ul className="mt-3 grid gap-3">
          {items.map((item) => (
            <BillLine key={item.dish_id} item={item} busy={busy}
              onQuantity={slip.kind === "order" ? undefined : (quantity) => genie.changeQuantity(item.dish_id, item.unit_price, quantity)} />
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-dashed border-edge pt-3">
          Total <span className="text-4xl font-extrabold">{rupees(total)}</span>
        </p>

        {slip.kind === "cart" && (
          <div className="mt-4 grid gap-2">
            {slip.cart.max_total && <p className="text-soft">Your limit for this order is {rupees(slip.cart.max_total)}.</p>}
            {slip.cart.problem && <p className="text-chilli">{slip.cart.problem}</p>}
            <button className="button-main" disabled={busy} onClick={genie.review}>
              Review order
            </button>
          </div>
        )}
        {slip.kind === "preview" && (
          <>
            <Receipt checks={slip.preview.checks} minutes={slip.preview.eta_minutes} />
            {/* The key clears what was typed when a new preview arrives. */}
            <Confirm key={slip.preview.confirmation_id} preview={slip.preview} busy={busy} onPlace={genie.place} />
          </>
        )}
        {slip.kind === "order" && (
          <OrderTracker order={slip.order} justPlaced={slip.justPlaced} busy={busy}
            onCancel={(id) => genie.cancel(id).then(onCancelled)} />
        )}
      </section>
    </div>
  );
}

function BillLine({ item, busy, onQuantity }: { item: Item; busy: boolean; onQuantity?: (quantity: number) => void }) {
  return (
    <li className="grid grid-cols-[16px_1fr_auto] gap-x-2.5 gap-y-1">
      <VegMark type={item.veg_type} />
      <span>{!onQuantity && `${item.quantity} × `}{item.name}</span>
      <span>{rupees(item.line_total)}</span>
      {onQuantity && (
        <span className="col-start-2">
          <QuantityButtons name={item.name} quantity={item.quantity} busy={busy} onChange={onQuantity} />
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

/** Places exactly the previewed order. The server checks the id, the total and the rules again. */
type ConfirmProps = {
  preview: Preview;
  busy: boolean;
  onPlace: (preview: Preview, typedTotal: number | null, acceptedRisk: boolean) => void;
};

function Confirm({ preview, busy, onPlace }: ConfirmProps) {
  const [typed, setTyped] = useState("");
  const [accepted, setAccepted] = useState(false);
  const needsTotal = preview.acknowledgement_required.some((need) => need.startsWith("acknowledged_total"));
  const risky = preview.unverified_allergens.map(plain).join(", ");
  const digits = typed.replace(/\D/g, "");
  const totalMatches = digits === String(preview.total);
  const ready = (!needsTotal || totalMatches) && (!risky || accepted);

  function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (ready) onPlace(preview, needsTotal ? Number(digits) : null, accepted);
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
            autoComplete="off" placeholder="Total in rupees" className="field mt-1" aria-describedby="total-note" />
          <span id="total-note" aria-live="polite" className="text-chilli">
            {!totalMatches && digits.length >= String(preview.total).length && "That isn’t the total shown above."}
          </span>
        </label>
      )}
      <button className="button-main" disabled={busy || !ready}>Place order, {rupees(preview.total)}</button>
    </form>
  );
}
