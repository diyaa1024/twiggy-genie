import Link from "next/link";
import { rupees } from "@/lib/format";
import type { Restaurant } from "@/lib/types";
import { CuisinePicture } from "./CuisinePicture";

// Written out in full, because Tailwind only finds class names it can read in the code.
const COLOURS: Record<string, string> = {
  "South Indian": "bg-turmeric",
  "North Indian": "bg-leaf",
  Biryani: "bg-chilli",
  Chinese: "bg-turmeric",
  "Street Food": "bg-brinjal",
  Seafood: "bg-leaf",
  Healthy: "bg-saffron",
  Desserts: "bg-chilli",
};

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const open = restaurant.accepting_orders;
  return (
    <li>
      <Link href={`/restaurant/${restaurant.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-paper sticker">
        <span className={`grid place-items-center border-b-2 border-ink py-4 ${COLOURS[restaurant.cuisine] ?? "bg-sand"} ${open ? "" : "opacity-60 grayscale"}`}>
          <CuisinePicture cuisine={restaurant.cuisine} className="h-28 transition-transform duration-300 ease-pop group-hover:-rotate-6 group-hover:scale-110" />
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
