"use client";

import { useEffect, useState } from "react";
import { getLocalities } from "@/lib/api";
import { typedAllergies, type FieldErrors } from "@/lib/checkForm";
import { plain } from "@/lib/format";
import type { Diet, Profile, ProfileInput } from "@/lib/types";
import { FieldNote, TextField } from "./TextField";

const DIETS: [Diet, string][] = [
  ["veg", "Vegetarian"],
  ["jain", "Jain"],
  ["eggetarian", "Eggetarian"],
  ["nonveg", "I eat everything"],
];
// The allergens every restaurant declares, so Genie can truly check them.
const ALLERGENS = ["peanut", "tree_nut", "dairy", "gluten", "soy", "egg", "shellfish"];

/** Reads the fields below from their form, once checkForm has passed it. */
export function readProfile(form: HTMLFormElement): ProfileInput {
  const data = new FormData(form);
  return {
    diet: data.get("diet") as Diet,
    allergens: [...data.getAll("allergens").map(String), ...typedAllergies(String(data.get("other_allergies")))],
    default_budget: Number(data.get("budget")) || null, // empty means no usual budget
    city: String(data.get("city")),
    locality: String(data.get("locality")),
  };
}

export function ProfileFields({ saved, errors }: { saved?: Profile; errors: FieldErrors }) {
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
        <TextField name="other_allergies" className="allergy-others mt-3" autoComplete="off" placeholder="mushroom, fish"
          defaultValue={saved?.unverified_allergens.map(plain).join(", ")} error={errors.other_allergies}
          label={<span className="text-soft">Others, separated by commas. Restaurants don’t list these,
            so Genie will warn you before each order.</span>} />
      </fieldset></div>

      <div className="place-fields grid gap-4 sm:grid-cols-2">
        <label>
          <span className="font-semibold">City</span>
          <select name="city" className="field mt-1" value={city ?? ""}
            onChange={(event) => setCity(event.target.value)}>
            {cities.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          <span className="font-semibold">Area</span>
          {/* The key resets the choice when the city changes. */}
          <select name="locality" className="field mt-1" key={`${city} ${cities.length}`}
            defaultValue={saved?.city === city ? saved?.locality : undefined}>
            {(localities[city ?? ""] ?? []).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div className="col-span-full -mt-4">
          <FieldNote id="city-note" error={failed ? "Can’t load the cities. Please refresh the page." : errors.city} />
        </div>
      </div>

      <TextField name="budget" className="budget-field" type="number" inputMode="numeric"
        defaultValue={saved ? (saved.default_budget ?? "") : 500} error={errors.budget}
        hint="Above this, Genie asks you to type the total before ordering."
        label={<span className="font-semibold">Usual budget for an order, in rupees</span>} />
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
