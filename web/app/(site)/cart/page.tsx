"use client";

import Link from "next/link";
import { DishPicture } from "@/components/DishPicture";
import { GeniePicture } from "@/components/GeniePicture";
import { HungryAgain } from "@/components/HungryAgain";
import { MoreDishes } from "@/components/MoreDishes";
import { OrderPanel } from "@/components/OrderPanel";
import { Banner, Panel } from "@/components/Panel";
import { Slip } from "@/components/Slip";
import { useSite } from "@/lib/site";

export default function CartPage() {
  const { slip } = useSite().genie;
  if (!slip) return <EmptyCart />;
  if (slip.kind === "order")
    return (
      <main className="page grid gap-6 pt-4 pb-16">
        <h1 className="sr-only">Your order</h1>
        <OrderPanel order={slip.order} justPlaced={slip.justPlaced} />
        <div className="flex flex-wrap gap-3">
          <Link href="/#near" className="button-quiet grid place-items-center">See restaurants</Link>
          <Link href="/orders" className="button-quiet grid place-items-center">All orders</Link>
        </div>
        <HungryAgain />
      </main>
    );

  return (
    <main className="page pt-4 pb-16">
      <Banner tint="bg-pista" title={slip.kind === "cart" ? "Your cart" : "Check your order"}
        food={[["Biryani", "Biryani"], ["Pani Puri"], ["Fruit Custard"], ["Paneer Tikka"]]}>
        {slip.kind === "cart" ? "Add a little more, or review it when you’re ready." : "Nothing is ordered until you press the button."}
      </Banner>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(340px,440px)_minmax(0,1fr)] lg:gap-10">
        <div>
          <Slip slip={slip} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/#near" className="button-quiet grid place-items-center">See restaurants</Link>
            <Link href="/chat" className="button-quiet grid place-items-center">Ask Genie</Link>
          </div>
        </div>
        <MoreDishes />
      </div>
    </main>
  );
}

function EmptyCart() {
  return (
    <main className="page grid flex-1 pt-4 pb-4">
      <Panel tint="bg-pista" className="grid place-items-center [--rangoli-at:50%] px-5 py-10 text-center">
        <DishPicture name="Veg Thali" className="absolute -bottom-[6%] -left-[4%] hidden h-[46%] md:block" />
        <DishPicture name="Pani Puri" className="absolute top-[6%] left-[3%] hidden h-[30%] md:block" />
        <DishPicture name="Hakka Noodles" cuisine="Chinese" className="absolute top-[5%] right-[2%] hidden h-[36%] md:block" />
        <DishPicture name="Rasmalai" className="absolute right-[4%] bottom-[5%] hidden h-[34%] md:block" />
        <div className="max-w-md">
          <GeniePicture rubs={0} className="mx-auto w-44" />
          <h1 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02] text-balance">Your cart is empty</h1>
          <p className="mt-3 mb-6 text-lg">Pick a restaurant, or tell Genie what you feel like eating.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/chat" className="button-dark">Ask Genie</Link>
            <Link href="/#near" className="button-quiet grid place-items-center">See restaurants</Link>
          </div>
        </div>
      </Panel>
    </main>
  );
}
