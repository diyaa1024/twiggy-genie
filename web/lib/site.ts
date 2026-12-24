"use client";

import { createContext, useContext } from "react";
import { plain } from "./format";
import type { Profile } from "./types";
import type { useGenie } from "./useGenie";

type SiteData = {
  profile: Profile;
  setProfile: (profile: Profile) => void;
  genie: ReturnType<typeof useGenie>;
  leave: () => void;
};

export const SiteContext = createContext<SiteData | null>(null);

/** The profile, cart and chat, shared by every page. components/Site.tsx fills it in. */
export function useSite(): SiteData {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite only works on pages inside Site");
  return site;
}

export const DIETS = { veg: "Veg", jain: "Jain", eggetarian: "Eggetarian", nonveg: "Any diet" };

/** Such as "Veg, no peanut" */
export function foodRules(profile: Profile): string {
  const avoid = [...profile.allergens, ...profile.unverified_allergens].map((name) => `no ${plain(name)}`);
  return [DIETS[profile.diet], ...avoid].join(", ");
}
