"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CuisinePicture } from "@/components/CuisinePicture";
import { DishRow } from "@/components/DishRow";
import { Panel } from "@/components/Panel";
import { useSite } from "@/lib/site";
import { Slip } from "@/components/Slip";
import { getMenu, plainError } from "@/lib/api";
import { rupees } from "@/lib/format";
import type { Menu } from "@/lib/types";
import { itemsIn, totalOf } from "@/lib/useGenie";

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const { genie } = useSite();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMenu(id).then(setMenu).catch((problem) => setError(plainError(problem)));
  }, [id]);

  if (!menu) return <main className="px-4 py-10 sm:px-8">{error ?? "Opening the menu…"}</main>;

  const { restaurant } = menu;
  const inCart = itemsIn(genie.slip);
  const orderable = restaurant.accepting_orders && restaurant.delivers_to_you;
  const safe = menu.dishes.filter((dish) => dish.allowed_for_you);
  const blocked = menu.dishes.filter((dish) => !dish.allowed_for_you);
  const row = (dish: Menu["dishes"][number]) => (
    <DishRow key={dish.id} dish={dish} cuisine={restaurant.cuisine} busy={genie.busy} orderable={orderable}
      quantity={inCart.find((item) => item.dish_id === dish.id)?.quantity ?? 0}
      onChange={(quantity) => genie.changeQuantity(dish.id, dish.price, quantity)} />
  );

  return (
    <main className="page grid gap-8 pt-4 pb-28 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-16 2xl:grid-cols-[minmax(0,1fr)_400px]">
      <div>
        <Link href="/" className="inline-grid min-h-11 place-items-center underline underline-offset-4">All restaurants</Link>
        <Panel tint="bg-turmeric" className="mt-2 flex items-center gap-5 p-5 sm:gap-8 sm:p-8">
          <CuisinePicture cuisine={restaurant.cuisine} className="h-20 flex-none sm:h-36" />
          <div>
            <h1 className="font-display text-3xl leading-tight sm:text-5xl">{restaurant.name}</h1>
            <p className="mt-1">{restaurant.cuisine}, {restaurant.rating.toFixed(1)} ★, open {restaurant.open_hours}</p>
            {!restaurant.accepting_orders && <p className="mt-1 text-chilli">{restaurant.closed_reason ?? "Not taking orders now"}</p>}
            {!restaurant.delivers_to_you && <p className="mt-1 text-chilli">Does not deliver to your city.</p>}
          </div>
        </Panel>

        <h2 className="mt-8 text-2xl font-extrabold">Menu</h2>
        {safe.length === 0 && <p className="mt-3">Nothing here fits your profile.</p>}
        <ul className="dish-grid mt-3">{safe.map(row)}</ul>
        {blocked.length > 0 && (
          <details className="mt-8">
            <summary className="min-h-11 cursor-pointer font-semibold">{blocked.length} dishes that don’t fit your profile</summary>
            <ul className="dish-grid mt-3">{blocked.map(row)}</ul>
          </details>
        )}
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-22">
          {genie.slip ? <Slip slip={genie.slip} /> : <p className="border-t border-dashed border-edge pt-4 text-soft">Your cart is empty. Add a dish to start a bill.</p>}
        </div>
      </aside>
      {inCart.length > 0 && (
        <Link href="/cart" className="button-main fixed inset-x-4 bottom-4 flex items-center justify-between shadow-lg lg:hidden">
          <span>View cart</span><span>{rupees(totalOf(genie.slip))}</span>
        </Link>
      )}
    </main>
  );
}
