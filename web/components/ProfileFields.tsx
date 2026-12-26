"use client";

import { useEffect, useState } from "react";
import { getLocalities } from "@/lib/api";
import { plain } from "@/lib/format";
import type { Diet, Profile, ProfileInput } from "@/lib/types";

const DIETS: [Diet, string][] = [
  ["veg", "Vegetarian"],
  ["jain", "Jain"],
  ["eggetarian", "Eggetarian"],
  ["nonveg", "I eat everything"],
];
// The allergens every restaurant declares, so Genie can truly check them.
const ALLERGENS = ["peanut", "tree_nut", "dairy", "gluten", "soy", "egg", "shellfish"];

/** Reads the fields below from their form. */
export function readProfile(form: HTMLFormElement): ProfileInput {
  const data = new FormData(form);
  const typed = String(data.get("other_allergies")).split(",");
  const budget = Number(data.get("budget"));
  return {
    diet: data.get("diet") as Diet,
    allergens: [...data.getAll("allergens").map(String), ...typed]
      .map((word) => word.trim())
      .filter(Boolean),
    default_budget: budget > 0 ? budget : null,
    city: String(data.get("city")),
    locality: String(data.get("locality")),
  };
}

export function ProfileFields({ saved }: { saved?: Profile }) {
  const [localities, setLocalities] = useState<Record<string, string[]>>({});
  const [chosenCity, setCity] = useState(saved?.city);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getLocalities()
      .then(setLocalities)
      .catch(() => setFailed(true));
  }, []);

  const cities = Object.keys(localities);
  const city = chosenCity ?? cities[0];

  return (
    <>
      <div><fieldset>
        <legend className="mb-2 font-semibold">What do you eat?</legend>
        <div className="flex flex-wrap gap-2">
          {DIETS.map(([value, label]) => (
            <Choice key={value} type="radio" name="diet" value={value} label={label}
              checked={value === (saved?.diet ?? "veg")} />
          ))}
        </div>
      </fieldset></div>

      <div><fieldset className="allergy-fields">
        <legend className="mb-2 font-semibold">Any allergies?</legend>
        <div className="allergy-choices flex flex-wrap gap-2">
          {ALLERGENS.map((name) => (
            <Choice key={name} type="checkbox" name="allergens" value={name} label={plain(name)}
              checked={saved?.allergens.includes(name) ?? false} />
          ))}
        </div>
        <label className="allergy-others mt-3 block">
          <span className="text-soft">Others, separated by commas. Restaurants don’t list these,
            so Genie will warn you before each order.</span>
          <input name="other_allergies" className="field mt-1" autoComplete="off"
            defaultValue={saved?.unverified_allergens.map(plain).join(", ")} placeholder="mushroom, fish" />
        </label>
      </fieldset></div>

      <div className="place-fields grid gap-4 sm:grid-cols-2">
        <label>
          <span className="font-semibold">City</span>
          <select name="city" required className="field mt-1" value={city ?? ""}
            onChange={(event) => setCity(event.target.value)}>
            {cities.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          <span className="font-semibold">Area</span>
          {/* The key resets the choice when the city changes. */}
          <select name="locality" required className="field mt-1" key={`${city} ${cities.length}`}
            defaultValue={saved?.city === city ? saved?.locality : undefined}>
            {(localities[city ?? ""] ?? []).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {failed && <p role="alert" className="text-chilli">Can’t load the cities. Please refresh the page.</p>}

      <label className="budget-field">
        <span className="font-semibold">Usual budget for an order, in rupees</span>
        <input name="budget" type="number" inputMode="numeric" min={1} max={100000} className="field mt-1"
          defaultValue={saved ? (saved.default_budget ?? "") : 500} />
        <span className="text-soft">Above this, Genie asks you to type the total before ordering.</span>
      </label>
    </>
  );
}

type ChoiceProps = {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  label: string;
  checked: boolean;
};

function Choice({ type, name, value, label, checked }: ChoiceProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center rounded-full border border-edge bg-paper px-4 first-letter:uppercase has-checked:border-ink has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <input type={type} name={name} value={value} defaultChecked={checked} className="sr-only" />
      <span className="first-letter:uppercase">{label}</span>
    </label>
  );
}
