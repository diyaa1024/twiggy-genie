"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DishPicture } from "@/components/DishPicture";
import { Slip } from "@/components/Slip";
import { getOrders } from "@/lib/api";
import { day, rupees } from "@/lib/format";
import type { Order } from "@/lib/types";
import { isActive } from "@/lib/useGenie";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () => getOrders().then(setOrders).catch((problem: Error) => setError(problem.message)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  // Order status changes with time, so keep asking while something is on its way.
  const waiting = orders?.some(isActive) ?? false;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const active = orders?.filter(isActive) ?? [];
  const past = orders?.filter((order) => !isActive(order)) ?? [];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-8">
      <h1 className="font-display text-[2.6rem] leading-tight">Your orders</h1>
      {!orders && <p className="mt-6">{error ?? "Finding your orders…"}</p>}
      {orders?.length === 0 && (
        <div className="mt-6 rounded-3xl bg-turmeric/60 px-5 py-10 text-center">
          <div className="flex justify-center gap-2">
            <DishPicture name="Pani Puri" className="w-28 sm:w-44" /><DishPicture name="Masala Dosa" cuisine="South Indian" className="w-28 sm:w-44" /><DishPicture name="Brownie" className="w-28 sm:w-44" />
          </div>
          <p className="mt-5 mb-5 text-xl font-semibold">No orders yet. What will be your first?</p>
          <Link href="/" className="button-dark">See restaurants</Link>
        </div>
      )}
      {active.length > 0 && (
        <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
          {active.map((order) => <Slip key={order.order_id} slip={{ kind: "order", order, justPlaced: false }} onCancelled={load} />)}
        </div>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold">Past orders</h2>
          <ul className="mt-2 divide-y divide-line">
            {past.map((order) => (
              <li key={order.order_id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                <div>
                  <h3 className="font-semibold">{order.restaurant_name}</h3>
                  <p>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")}</p>
                  <p className="text-sm text-soft">{day(order.placed_at)}, {order.status === "CANCELLED" ? "cancelled" : "delivered"}</p>
                </div>
                <div className="flex items-center gap-5">
                  <span>{rupees(order.total)}</span>
                  <Link href={`/restaurant/${order.restaurant_id}`} className="button-quiet grid place-items-center">See menu</Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
