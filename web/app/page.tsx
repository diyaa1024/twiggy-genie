"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChatLog } from "@/components/ChatLog";
import { Slip } from "@/components/Slip";
import { StartScreen } from "@/components/StartScreen";
import { WishBox } from "@/components/WishBox";
import { getProfile, logOut } from "@/lib/api";
import { plain } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { useGenie } from "@/lib/useGenie";

const DIETS = { veg: "Veg", jain: "Jain", eggetarian: "Eggetarian", nonveg: "Everything" };

export default function GeniePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const toLogin = useCallback(() => {
    logOut();
    router.replace("/login");
  }, [router]);
  const genie = useGenie(toLogin);

  useEffect(() => {
    // useGenie shows any error, and sends logged-out visitors to the login page.
    getProfile().then(setProfile).catch(() => {});
  }, []);

  // Nothing private is drawn before the server has confirmed who this is.
  if (!profile) return <p className="p-6 text-soft">{genie.notice ?? "Opening Genie…"}</p>;

  const { items, slip } = genie;
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-6 py-3">
        <button onClick={genie.startAgain} className="min-h-11 font-display text-2xl font-bold" title="Start a new chat">Genie</button>
        <Link href="/profile" className="text-right text-sm text-soft underline-offset-4 hover:underline">{summary(profile)}</Link>
      </header>
      {items.length === 0 && !slip ? (
        <div className="flex flex-1 flex-col overflow-y-auto"><StartScreen onSend={genie.send} /></div>
      ) : (
        <main className={`grid min-h-0 flex-1 ${slip ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
          <div className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
              <div className="mx-auto max-w-2xl">
                <ChatLog items={items} busy={genie.busy}>
                  {/* On a phone the slip is part of the chat. */}
                  {slip && <div className="lg:hidden"><SlipFor genie={genie} /></div>}
                </ChatLog>
              </div>
            </div>
            <div className="mx-auto w-full max-w-2xl px-6 pt-3 pb-5 lg:max-w-[45rem]">
              <WishBox onSend={genie.send} busy={genie.busy} hint="Reply to Genie" />
            </div>
          </div>
          {slip && <aside className="hidden overflow-x-hidden overflow-y-auto pt-4 pr-6 pb-6 lg:block"><SlipFor genie={genie} /></aside>}
        </main>
      )}
    </div>
  );
}

function SlipFor({ genie }: { genie: ReturnType<typeof useGenie> }) {
  return genie.slip && (
    <Slip slip={genie.slip} notice={genie.notice} busy={genie.busy} onSend={genie.send}
      onQuantity={genie.changeQuantity} onCancel={genie.cancel} />
  );
}

function summary(profile: Profile): string {
  const avoid = [...profile.allergens, ...profile.unverified_allergens].map((name) => `no ${plain(name)}`);
  return [DIETS[profile.diet], ...avoid, profile.locality].join(", ");
}
