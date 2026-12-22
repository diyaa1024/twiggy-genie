import Link from "next/link";
import { rupees } from "@/lib/format";
import type { Restaurant } from "@/lib/types";
import { CuisinePicture } from "./CuisinePicture";

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const open = restaurant.accepting_orders;
  return (
    <li>
      <Link href={`/restaurant/${restaurant.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-paper hover:border-edge">
        <span className={`grid place-items-center bg-sand py-4 ${open ? "" : "opacity-60 grayscale"}`}>
          <CuisinePicture cuisine={restaurant.cuisine} className="h-28 transition-transform group-hover:-rotate-3" />
        </span>
        <span className="flex flex-1 flex-col gap-1 p-4">
          <span className="flex items-baseline justify-between gap-3">
            <strong className="font-display text-xl">{restaurant.name}</strong>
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
