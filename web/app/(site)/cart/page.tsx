"use client";

import Link from "next/link";
import { LampPicture } from "@/components/Illustrations";
import { useSite } from "@/components/Site";
import { Slip } from "@/components/Slip";

const TITLES = { cart: "Your cart", preview: "Check your order", order: "Your order" };

export default function CartPage() {
  const { slip } = useSite().genie;
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-8 pb-16">
      <h1 className="mb-6 font-display text-[2.6rem] leading-tight">{slip ? TITLES[slip.kind] : "Your cart is empty"}</h1>
      {slip ? <Slip slip={slip} /> : (
        <>
          <LampPicture className="w-44" />
          <p className="mt-6 mb-5">Pick a restaurant, or tell Genie what you feel like eating.</p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="button-quiet grid place-items-center">See restaurants</Link>
        {slip?.kind === "order"
          ? <Link href="/orders" className="button-quiet grid place-items-center">All orders</Link>
          : <Link href="/chat" className="button-quiet grid place-items-center">Ask Genie</Link>}
      </div>
    </main>
  );
}
