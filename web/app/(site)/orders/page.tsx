"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DishPicture } from "@/components/DishPicture";
import { HungryAgain } from "@/components/HungryAgain";
import { OrderPanel } from "@/components/OrderPanel";
import { Banner, Panel } from "@/components/Panel";
import { getOrders, plainError } from "@/lib/api";
import { day, rupees } from "@/lib/format";
import type { Order } from "@/lib/types";
import { isActive } from "@/lib/useGenie";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () => getOrders().then(setOrders).catch((problem) => setError(plainError(problem))),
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
    <main className="page flex flex-1 flex-col pt-4 pb-10">
      {orders?.length !== 0 && (
        <Banner title="Your orders" tint="bg-apricot" food={[["Prawn Curry"], ["Aloo Paratha"], ["Brownie"], ["Bhel Puri"]]}>
          {active.length > 0 ? `${active.length} on the way, ${past.length} finished.` : `${past.length} finished.`}
        </Banner>
      )}
      {!orders && <p className="mt-6">{error ?? "Finding your orders…"}</p>}
      {orders?.length === 0 && (
        <Panel tint="bg-apricot" className="grid flex-1 content-center [--rangoli-at:50%] justify-items-center px-5 py-12 text-center">
          <h1 className="font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02] text-balance">What will your first order be?</h1>
          <div className="my-8 flex justify-center gap-2 sm:gap-6">
            <DishPicture name="Pani Puri" className="w-[28%] sm:w-[clamp(11rem,20vw,22rem)]" /><DishPicture name="Masala Dosa" cuisine="South Indian" className="w-[28%] sm:w-[clamp(11rem,20vw,22rem)]" /><DishPicture name="Brownie" className="w-[28%] sm:w-[clamp(11rem,20vw,22rem)]" />
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/#near" className="button-dark">See restaurants</Link>
            <Link href="/chat" className="button-quiet grid place-items-center">Ask Genie</Link>
          </div>
        </Panel>
      )}
      {active.length > 0 && (
        <div className="mt-6 grid gap-6">
          {active.map((order) => <OrderPanel key={order.order_id} order={order} justPlaced={false} onCancelled={load} />)}
        </div>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold">Past orders</h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-4">
            {past.map((order) => (
              <li key={order.order_id} className="flex gap-4 rounded-3xl bg-paper p-4">
                <span className="grid size-24 flex-none place-items-center rounded-2xl bg-sand">
                  <DishPicture name={order.items[0].name} className={`w-[84%] ${order.status === "CANCELLED" ? "opacity-60 grayscale" : ""}`} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="font-semibold">{order.restaurant_name}</h3>
                  <p>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")}</p>
                  <p className="text-sm text-soft">{day(order.placed_at)}, {order.status === "CANCELLED" ? "cancelled" : "delivered"}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                  <strong className="text-xl">{rupees(order.total)}</strong>
                  <Link href={`/restaurant/${order.restaurant_id}`} className="button-quiet grid place-items-center">See menu</Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {orders && orders.length > 0 && <HungryAgain />}
    </main>
  );
}
