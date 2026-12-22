"use client";

import { useState } from "react";
import { rupees } from "@/lib/format";
import type { Cart, Order, Preview } from "@/lib/types";
import type { Step } from "@/lib/useGenie";

/** Genie's tool calls on one line. Open while it works, folded when done, unless you choose. */
export function StepsLine({ steps }: { steps: Step[] }) {
  const working = steps.some((step) => !step.result);
  const refused = steps.filter((step) => step.result && !step.result.ok).length;
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? working;
  const count = `${steps.length} ${steps.length === 1 ? "step" : "steps"}`;

  return (
    <div className="text-sm text-soft">
      <button onClick={() => setChosen(!open)} aria-expanded={open} className="min-h-11 hover:text-ink">
        {working ? "Working on it…" : `${count}, ${refused ? `${refused} refused` : "all done"}`}{" "}
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ol className="border-l-2 border-line pl-3.5">
          {steps.map((step) => <StepRow key={step.id} step={step} />)}
        </ol>
      )}
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const { title, detail } = describe(step);
  const failed = step.result && !step.result.ok;
  return (
    <li className="py-1">
      <span className={failed ? "font-medium text-chilli" : "font-medium text-ink"}>{title}</span> {detail}
      <span className="block text-soft">
        {step.tool}{step.result && `, ${step.result.ms} ms`}
      </span>
    </li>
  );
}

const TITLES: Record<string, string> = {
  search_restaurants: "Searched restaurants",
  get_menu: "Read a menu",
  add_to_cart: "Updated your cart",
  view_cart: "Looked at your cart",
  preview_order: "Checked the order",
  place_order: "Placed the order",
  track_order: "Checked your order’s status",
  cancel_order: "Cancelled the order",
};

function describe({ tool, input, result }: Step): { title: string; detail: string } {
  const title = TITLES[tool] ?? tool;
  if (!result) return { title, detail: "…" };
  if (!result.ok) return { title: "Refused", detail: String(result.output.message ?? "") };

  switch (tool) {
    case "search_restaurants": {
      const found = Number(result.output.total_restaurants);
      const hidden = Number(result.output.hidden_dish_count);
      return { title, detail: `${found} found${hidden ? `, ${hidden} dishes left out as unsafe for you` : ""}` };
    }
    case "get_menu":
      return { title, detail: (result.output.restaurant as { name: string }).name };
    case "add_to_cart": {
      const item = (result.output as unknown as Cart).items.find((dish) => dish.dish_id === input.dish_id);
      return { title, detail: item ? `${item.quantity} × ${item.name}` : "Removed a dish" };
    }
    case "preview_order": {
      const preview = result.output as unknown as Preview;
      return { title, detail: `${rupees(preview.total)}, ${preview.eta_minutes} min` };
    }
    case "place_order":
      return { title, detail: rupees((result.output as unknown as Order).total) };
    default:
      return { title, detail: "" };
  }
}
