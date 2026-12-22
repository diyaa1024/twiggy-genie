"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getProfile, logOut } from "@/lib/api";
import { plain } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { itemsIn, useGenie, type Notice } from "@/lib/useGenie";

type SiteData = {
  profile: Profile;
  setProfile: (profile: Profile) => void;
  genie: ReturnType<typeof useGenie>;
  leave: () => void;
};

const SiteContext = createContext<SiteData | null>(null);

/** The profile, cart and chat. They live here, above the pages, so moving around keeps them. */
export function useSite(): SiteData {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite only works on pages inside Site");
  return site;
}

export function Site({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const leave = useCallback(() => {
    logOut();
    router.replace("/login");
  }, [router]);
  const genie = useGenie(leave);

  useEffect(() => {
    // useGenie shows any error, and sends logged-out visitors to the login page.
    getProfile().then(setProfile).catch(() => {});
  }, []);

  // Nothing private is drawn before the server has confirmed who this is.
  if (!profile) return <p className="p-6 text-soft">{genie.notice?.text ?? "Opening Genie…"}</p>;

  const count = itemsIn(genie.slip).reduce((sum, item) => sum + item.quantity, 0);
  return (
    <SiteContext value={{ profile, setProfile, genie, leave }}>
      <div className="flex min-h-dvh flex-col">
        <div className="sticky top-0 z-10 bg-cream">
          <header className="flex h-16 items-center gap-4 border-b border-line px-4 sm:gap-7 sm:px-8">
            <Link href="/" className="mr-auto font-display text-2xl font-bold">Genie</Link>
            <nav aria-label="Main" className="flex gap-4 text-[15px] sm:gap-7">
              <NavLink href="/chat">Ask Genie</NavLink>
              <NavLink href="/orders">Orders</NavLink>
              <NavLink href="/cart">Cart{count > 0 && ` (${count})`}</NavLink>
              <NavLink href="/profile">Profile</NavLink>
            </nav>
          </header>
          {genie.notice && <NoticeBar notice={genie.notice} busy={genie.busy} onClose={genie.clearNotice} />}
        </div>
        {children}
      </div>
    </SiteContext>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname() === href;
  return (
    <Link href={href} aria-current={here ? "page" : undefined}
      className={`grid min-h-11 place-items-center underline-offset-8 hover:underline ${here ? "font-semibold underline decoration-saffron decoration-2" : ""}`}>
      <span>{children}</span>
    </Link>
  );
}

/** Refusals from the server appear under the header, so they are visible on every page. */
function NoticeBar({ notice, busy, onClose }: { notice: Notice; busy: boolean; onClose: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-edge bg-paper px-4 py-3 sm:px-8">
      <p className="max-w-[70ch] flex-1 basis-64 text-chilli">{notice.text}</p>
      {notice.fix && <button className="button-quiet" disabled={busy} onClick={notice.fix.run}>{notice.fix.label}</button>}
      <button className="min-h-11 text-soft underline underline-offset-4" onClick={onClose}>Close</button>
    </div>
  );
}

const DIETS = { veg: "Veg", jain: "Jain", eggetarian: "Eggetarian", nonveg: "Any diet" };

/** Such as "Veg, no peanut" */
export function foodRules(profile: Profile): string {
  const avoid = [...profile.allergens, ...profile.unverified_allergens].map((name) => `no ${plain(name)}`);
  return [DIETS[profile.diet], ...avoid].join(", ");
}
