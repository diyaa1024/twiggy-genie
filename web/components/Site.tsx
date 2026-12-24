"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getProfile, logOut } from "@/lib/api";
import { SiteContext } from "@/lib/site";
import type { Profile } from "@/lib/types";
import { useGenie, type Notice } from "@/lib/useGenie";
import { Landing } from "./Landing";
import { Logo } from "./Logo";
import { SiteBar } from "./TopBar";

/** Keeps the profile, cart and chat above the pages, so moving around does not lose them. */
export function Site({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [visitor, setVisitor] = useState(false);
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
  if (!profile) return <p className="grid min-h-dvh place-items-center bg-turmeric p-6">{genie.notice?.text ?? <Logo className="text-7xl" />}</p>;

  return (
    <SiteContext value={{ profile, setProfile, genie, leave }}>
      <div className="flex min-h-dvh flex-col">
        <div className="sticky top-0 z-20 bg-cream">
          {/* On the home page the bar is part of the hero instead. */}
          {path !== "/" && <div className="border-b border-line"><SiteBar /></div>}
          {genie.notice && <NoticeBar notice={genie.notice} busy={genie.busy} onClose={genie.clearNotice} />}
        </div>
        {children}
      </div>
    </SiteContext>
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
