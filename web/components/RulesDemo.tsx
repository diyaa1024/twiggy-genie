"use client";

import { useState } from "react";
import { rupees } from "@/lib/format";
import { DishPicture } from "./DishPicture";

/** Real dishes from the dataset, with their real prices and allergens. */
const DISHES = [
  { name: "Masala Dosa", cuisine: "South Indian", price: 286, veg: true, jain: false, allergens: [] as string[], tint: "bg-turmeric/45" },
  { name: "Lemon Rice", price: 228, veg: true, jain: true, allergens: ["peanut"], tint: "bg-pista/60" },
  { name: "Butter Chicken", price: 272, veg: false, jain: false, allergens: ["dairy"], tint: "bg-apricot/50" },
  { name: "Idli Sambar", price: 286, veg: true, jain: true, allergens: [], tint: "bg-pista/60" },
  { name: "Prawn Curry", price: 395, veg: false, jain: false, allergens: ["shellfish"], tint: "bg-turmeric/45" },
  { name: "Rasmalai", price: 148, veg: true, jain: true, allergens: ["dairy", "tree nut"], tint: "bg-brinjal/20" },
  { name: "Medu Vada", price: 343, veg: true, jain: true, allergens: [], tint: "bg-apricot/50" },
  { name: "Kathi Roll", price: 136, veg: false, jain: false, allergens: ["gluten", "egg"], tint: "bg-brinjal/20" },
];
type Dish = (typeof DISHES)[number];

const RULES = [
  { name: "Veg", breaks: (dish: Dish) => !dish.veg && "Not veg" },
  { name: "Jain", breaks: (dish: Dish) => !dish.jain && "Not Jain" },
  { name: "No peanut", breaks: (dish: Dish) => dish.allergens.includes("peanut") && "Contains peanut" },
  { name: "No dairy", breaks: (dish: Dish) => dish.allergens.includes("dairy") && "Contains dairy" },
  { name: "Under ₹300", breaks: (dish: Dish) => dish.price > 300 && "Over ₹300" },
];

/** A small working model of what Genie does. The real checks are in api/guardrails.py. */
export function RulesDemo() {
  const [chosen, setChosen] = useState<string[]>(["Veg"]);
  const toggle = (name: string) => setChosen(chosen.includes(name) ? chosen.filter((rule) => rule !== name) : [...chosen, name]);
  const active = RULES.filter((rule) => chosen.includes(rule.name));
  const results = DISHES.map((dish) => ({ dish, reason: active.map((rule) => rule.breaks(dish)).find(Boolean) }));
  const left = results.filter(({ reason }) => !reason).length;

  return (
    <section id="dishes" aria-labelledby="rules" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-16 sm:px-8 lg:py-24">
      <div className="grid items-end gap-6 lg:grid-cols-[1.1fr_1fr]">
        <h2 id="rules" className="font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[1.02] text-balance">Set your rules. See what’s left.</h2>
        <div>
          <div className="flex flex-wrap gap-2.5">
            {RULES.map(({ name }) => (
              <button key={name} aria-pressed={chosen.includes(name)} onClick={() => toggle(name)}
                className="min-h-12 rounded-full border border-edge bg-paper px-5 font-semibold transition-transform active:scale-95 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">{name}</button>
            ))}
          </div>
          <p aria-live="polite" className="mt-4 text-lg">{left === 0 ? "Nothing here fits. Genie would keep looking." : `${left} of ${DISHES.length} dishes ${left === 1 ? "fits" : "fit"} you.`}</p>
        </div>
      </div>
      <ul className="mt-9 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {results.map(({ dish, reason }) => (
          <li key={dish.name} className={`rule-dish rounded-3xl p-4 sm:p-5 ${dish.tint} ${reason ? "is-out" : ""}`}>
            <DishPicture name={dish.name} cuisine={dish.cuisine} className="mx-auto w-full max-w-52" />
            <h3 className="mt-3 text-lg leading-tight font-bold sm:text-xl">{dish.name}</h3>
            <p className={reason ? "font-semibold text-chilli" : "text-soft"}>{reason || rupees(dish.price)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
