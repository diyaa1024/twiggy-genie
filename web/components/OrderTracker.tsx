"use client";

import { useState } from "react";
import { clock } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const NAMES: Record<OrderStatus, string> = {
  PLACED: "Placed",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

type Props = { order: Order; justPlaced: boolean; busy: boolean; onCancel: (orderId: string) => void };

export function OrderTracker({ order, justPlaced, busy, onCancel }: Props) {
  const [asking, setAsking] = useState(false);
  const cancelled = order.status === "CANCELLED";
  // A cancelled order will never reach the later steps, so leave them out.
  const steps = cancelled ? order.timeline.filter((step) => step.reached) : order.timeline;

  return (
    <>
      <ol className="my-3 grid gap-2 text-[15px]" aria-label={`Status: ${NAMES[order.status]}`}>
        {steps.map((step) => {
          const now = step.status === order.status;
          return (
            <li key={step.status} className={`flex items-center gap-3 ${now ? "font-semibold" : "text-soft"}`}>
              <span className={`size-2.5 flex-none rounded-full border-2 ${now ? "border-saffron bg-saffron" : step.reached ? "border-leaf bg-leaf" : "border-edge"}`} />
              {NAMES[step.status]}
            </li>
          );
        })}
      </ol>
      {!cancelled && (
        <>
          <p className={`stamp absolute top-1/2 right-5 ${justPlaced ? "stamp-lands" : ""}`}>GRANTED</p>
          <p className="text-[15px]">Estimated arrival: {clock(order.estimated_delivery_at)}</p>
        </>
      )}
      {order.can_cancel && !asking && (
        <button className="button-quiet mt-3 w-full" onClick={() => setAsking(true)}>Cancel order</button>
      )}
      {order.can_cancel && asking && (
        <div className="mt-3 grid gap-2">
          <p>Cancel this order?</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="button-quiet" disabled={busy} onClick={() => onCancel(order.order_id)}>Yes, cancel</button>
            <button className="button-quiet" onClick={() => setAsking(false)}>Keep it</button>
          </div>
        </div>
      )}
    </>
  );
}
