import { plain, rupees } from "@/lib/format";
import type { Dish } from "@/lib/types";
import { DishPicture } from "./DishPicture";
import { QuantityButtons } from "./QuantityButtons";
import { VegMark } from "./VegMark";

const SPICE = ["Not spicy", "Mild", "Mild", "Medium", "Spicy", "Very spicy"];

type Props = { dish: Dish; cuisine: string; quantity: number; busy: boolean; orderable: boolean; onChange: (quantity: number) => void };

export function DishRow({ dish, cuisine, quantity, busy, orderable, onChange }: Props) {
  const allergens = dish.allergens
    ? dish.allergens.length ? `Contains ${dish.allergens.map(plain).join(", ")}` : "No listed allergens"
    : "Allergens not known";
  return (
    <li className="flex items-center justify-between gap-4 rounded-3xl bg-paper p-3 pr-4">
      <div className="flex gap-3">
        <span className="grid size-16 flex-none place-items-center self-center rounded-2xl bg-sand sm:mr-1 sm:size-24">
          <DishPicture name={dish.name} cuisine={cuisine} className={`w-[84%] ${dish.allowed_for_you ? "" : "opacity-50 grayscale"}`} />
        </span>
        <div>
          <h3 className="flex gap-2 font-semibold"><VegMark type={dish.veg_type} />{dish.name}</h3>
          <p>{rupees(dish.price)}</p>
          <p className="text-sm text-soft">{SPICE[dish.spice_level]}, {dish.rating.toFixed(1)} ★. {allergens}.</p>
          {dish.blocked_reason && <p className="text-sm text-chilli">Not for you: {dish.blocked_reason}</p>}
        </div>
      </div>
      {/* Hiding the button is only a courtesy. The server refuses these dishes too. */}
      {dish.allowed_for_you && orderable && (
        quantity > 0
          ? <QuantityButtons name={dish.name} quantity={quantity} busy={busy} onChange={onChange} />
          : <button className="button-quiet flex-none font-semibold" disabled={busy} aria-label={`Add ${dish.name}`} onClick={() => onChange(1)}>Add</button>
      )}
    </li>
  );
}
