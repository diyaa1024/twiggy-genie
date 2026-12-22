import { plain, rupees } from "@/lib/format";
import type { Dish } from "@/lib/types";
import { QuantityButtons } from "./QuantityButtons";
import { VegMark } from "./VegMark";

const SPICE = ["Not spicy", "Mild", "Mild", "Medium", "Spicy", "Very spicy"];

type Props = { dish: Dish; quantity: number; busy: boolean; orderable: boolean; onChange: (quantity: number) => void };

export function DishRow({ dish, quantity, busy, orderable, onChange }: Props) {
  const allergens = dish.allergens
    ? dish.allergens.length ? `Contains ${dish.allergens.map(plain).join(", ")}` : "No listed allergens"
    : "Allergens not known";
  return (
    <li className="flex items-center justify-between gap-4 py-4">
      <div className="flex gap-3">
        <VegMark type={dish.veg_type} />
        <div>
          <h3 className="font-semibold">{dish.name}</h3>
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
