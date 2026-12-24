"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCart, getMenu } from "@/lib/api";
import { useSite } from "@/lib/site";
import type { Menu } from "@/lib/types";
import { itemsIn } from "@/lib/useGenie";
import { DishRow } from "./DishRow";

/** Beside the cart: other dishes from the same restaurant that fit this person's rules. */
export function MoreDishes() {
  const { genie } = useSite();
  const [menu, setMenu] = useState<Menu | null>(null);

  useEffect(() => {
    // A previewed order doesn't say which restaurant it is, but the cart behind it does.
    getCart()
      .then((cart) => (cart.restaurant ? getMenu(cart.restaurant.id) : null))
      .then(setMenu)
      .catch(() => {}); // only an extra: the cart itself works without it
  }, []);

  if (!menu) return null;
  const inCart = itemsIn(genie.slip).map((item) => item.dish_id);
  const others = menu.dishes.filter((dish) => dish.allowed_for_you && !inCart.includes(dish.id)).slice(0, 6);
  if (others.length === 0) return null;
  return (
    <section aria-labelledby="more">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 id="more" className="text-2xl font-extrabold">More from this kitchen</h2>
        <Link href={`/restaurant/${menu.restaurant.id}`} className="inline-grid min-h-11 place-items-center underline underline-offset-4">See the full menu</Link>
      </div>
      <ul className="dish-grid mt-3">
        {others.map((dish) => (
          <DishRow key={dish.id} dish={dish} cuisine={menu.restaurant.cuisine} quantity={0} busy={genie.busy}
            orderable={menu.restaurant.accepting_orders && menu.restaurant.delivers_to_you}
            onChange={(quantity) => genie.changeQuantity(dish.id, dish.price, quantity)} />
        ))}
      </ul>
    </section>
  );
}
