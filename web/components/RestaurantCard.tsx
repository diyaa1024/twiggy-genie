import Link from "next/link";
import { rupees } from "@/lib/format";
import type { Restaurant } from "@/lib/types";
import { DishPicture } from "./DishPicture";

// Written out in full, because Tailwind only finds class names it can read in the code.
const COLOURS: Record<string, string> = {
  "South Indian": "bg-turmeric/60",
  "North Indian": "bg-apricot/60",
  Biryani: "bg-pista/70",
  Chinese: "bg-turmeric/60",
  "Street Food": "bg-pista/70",
  Seafood: "bg-brinjal/25",
  Healthy: "bg-apricot/60",
  Desserts: "bg-brinjal/25",
};
// The best dish in front, and another peeking in from the corner.
const PLACES = ["h-36 group-hover:scale-105", "absolute -right-7 -bottom-6 h-24 group-hover:-translate-x-2 group-hover:-rotate-6"];

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const open = restaurant.accepting_orders;
  const kinds = restaurant.top_dishes.map((dish) => dish.name.split(" (")[0]); // "Rasmalai (Large)" -> "Rasmalai"
  const pictures = [...new Set(kinds)].slice(0, 2);
  return (
    <li>
      <Link href={`/restaurant/${restaurant.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-paper border border-line transition-shadow hover:shadow-lg">
        <span className={`relative grid h-44 place-items-center overflow-hidden ${COLOURS[restaurant.cuisine] ?? "bg-sand"} ${open ? "" : "opacity-60 grayscale"}`}>
          {pictures.map((name, n) => (
            <DishPicture key={name} name={name} cuisine={restaurant.cuisine}
              className={`transition-transform duration-300 ease-quick ${PLACES[n]}`} />
          ))}
        </span>
        <span className="flex flex-1 flex-col gap-1 p-4">
          <span className="flex items-baseline justify-between gap-3">
            <strong className="text-2xl leading-tight font-extrabold">{restaurant.name}</strong>
            <span className="flex-none text-sm">{restaurant.rating.toFixed(1)} ★</span>
          </span>
          <span className="text-soft">{restaurant.cuisine}, {restaurant.fastest_eta_minutes} min</span>
          {!open && <span className="text-chilli">{restaurant.closed_reason ?? "Not taking orders now"}</span>}
          <span className="mt-2 grid gap-1 border-t border-dashed border-edge pt-3 text-[15px]">
            {restaurant.top_dishes.slice(0, 2).map((dish) => (
              <span key={dish.id} className="flex justify-between gap-3"><span>{dish.name}</span><span>{rupees(dish.price)}</span></span>
            ))}
          </span>
        </span>
      </Link>
    </li>
  );
}
