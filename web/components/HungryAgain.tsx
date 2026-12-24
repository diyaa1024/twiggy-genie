"use client";

import { useEffect, useState } from "react";
import { getRestaurants } from "@/lib/api";
import type { Restaurant } from "@/lib/types";
import { RestaurantCard } from "./RestaurantCard";

/** Four restaurants to go to next, under an order. */
export function HungryAgain() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  useEffect(() => {
    getRestaurants("").then(setRestaurants).catch(() => {}); // only an extra: the page works without it
  }, []);

  if (restaurants.length === 0) return null;
  return (
    <section aria-labelledby="next" className="mt-10">
      <h2 id="next" className="text-2xl font-extrabold">Hungry again?</h2>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-5">
        {restaurants.slice(0, 4).map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)}
      </ul>
    </section>
  );
}
