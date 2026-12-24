"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getProfile, logOut } from "@/lib/api";
import { plain } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { itemsIn, useGenie, type Notice } from "@/lib/useGenie";
import { Landing } from "./Landing";
import { Logo } from "./Logo";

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
  const path = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [visitor, setVisitor] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const leave = useCallback(() => {
    logOut();
    // The home page has something to show people without an account. The others don't.
    if (window.location.pathname === "/") setVisitor(true);
    else router.replace("/login");
  }, [router]);
  const genie = useGenie(leave);

  useEffect(() => {
    // useGenie shows any error, and sends logged-out visitors to the login page.
    getProfile().then(setProfile).catch(() => {});
  }, []);

  // Nothing private is drawn before the server has confirmed who this is.
  if (visitor && path === "/") return <Landing />;
  if (!profile) return <p className="grid min-h-dvh place-items-center bg-chilli p-6 text-paper">{genie.notice?.text ?? <Logo className="text-7xl" />}</p>;

  const count = itemsIn(genie.slip).reduce((sum, item) => sum + item.quantity, 0);
  return (
    <SiteContext value={{ profile, setProfile, genie, leave }}>
      <div className="flex min-h-dvh flex-col">
        <div className="sticky top-0 z-10 bg-cream">
          <header className="relative flex h-16 items-center gap-3 border-b-2 border-ink px-4 sm:gap-7 sm:px-8">
            <Link href="/" className="mr-auto"><Logo className="text-[1.55rem] sm:text-[2.1rem]" /></Link>
            {/* A row on wide screens. On phones, a panel that the Menu button opens. */}
            <nav id="menu" aria-label="Main" onClick={() => setMenuOpen(false)}
              className={`${menuOpen ? "grid" : "hidden"} absolute inset-x-3 top-[4.5rem] gap-1 rounded-2xl border-2 border-ink bg-turmeric p-3 text-xl shadow-[4px_4px_0_var(--color-ink)] sm:static sm:flex sm:gap-7 sm:border-0 sm:bg-transparent sm:p-0 sm:text-[17px] sm:shadow-none`}>
              <NavLink href="/chat">Ask Genie</NavLink>
              <NavLink href="/orders">Orders</NavLink>
              <NavLink href="/profile">Profile</NavLink>
            </nav>
            {/* The key replays the hop whenever the number changes. */}
            <Link key={count} href="/cart" className={`button-quiet grid flex-none place-items-center whitespace-nowrap ${count > 0 ? "cart-hop bg-saffron!" : ""}`}>
              <span>Cart{count > 0 && ` (${count})`}</span>
            </Link>
            <button className="button-quiet flex-none sm:hidden" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? "Close" : "Menu"}
            </button>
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
      className={`grid min-h-12 place-items-center font-semibold underline-offset-8 hover:underline ${here ? "underline decoration-chilli decoration-[3px]" : ""}`}>
      <span>{children}</span>
    </Link>
  );
}

/** Refusals from the server appear under the header, so they are visible on every page. */
function NoticeBar({ notice, busy, onClose }: { notice: Notice; busy: boolean; onClose: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b-2 border-ink bg-paper px-4 py-3 sm:px-8">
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
