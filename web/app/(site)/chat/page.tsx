"use client";

import Link from "next/link";
import { ChatLog } from "@/components/ChatLog";
import { EmptyChat } from "@/components/EmptyChat";
import { GeniePicture } from "@/components/GeniePicture";
import { Panel } from "@/components/Panel";
import { Rangoli } from "@/components/Scenery";
import { Slip } from "@/components/Slip";
import { WishBox } from "@/components/WishBox";
import { plain, rupees } from "@/lib/format";
import { DIETS, useSite } from "@/lib/site";
import type { Profile } from "@/lib/types";

/** Three columns that fill the screen: Genie, the chat and the bill. Phones get only the chat. */
export default function ChatPage() {
  const { genie, profile } = useSite();
  const { items, slip, chatting } = genie;
  const empty = items.length === 0 && !chatting;
  return (
    <main className="page grid h-[calc(100dvh-65px)] gap-5 pb-4 sm:h-[calc(100dvh-81px)] sm:pt-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[300px_minmax(0,1fr)_360px] 2xl:grid-cols-[340px_minmax(0,1fr)_400px]">
      <Panel tint="bg-turmeric" className="hidden flex-col justify-between overflow-y-auto p-6 xl:flex">
        <GeniePicture rubs={0} className="mx-auto w-[min(78%,30vh)]" />
        <KnownRules profile={profile} />
      </Panel>

      <div className="relative isolate flex min-h-0 flex-col overflow-hidden sm:rounded-[2rem] sm:bg-sand sm:p-6">
        <Rangoli className="absolute top-1/2 left-1/2 -z-10 hidden w-[52rem] max-w-none text-paper opacity-70 sm:block" />
        <div className="min-h-0 flex-1 overflow-y-auto pt-4 sm:pt-0">
          {empty && <EmptyChat onSend={genie.send} busy={chatting} />}
          <div className={empty ? "" : "mx-auto max-w-3xl"}>
            <ChatLog items={items} busy={chatting}>
              {/* On a phone the slip is part of the chat. */}
              {slip && <div className="mt-4 lg:hidden"><Slip slip={slip} /></div>}
            </ChatLog>
          </div>
        </div>
        <div className={`w-full pt-4 ${empty ? "" : "mx-auto max-w-3xl"}`}>
          <WishBox onSend={genie.send} busy={chatting} hint={items.length ? "Reply to Genie" : "Dosa, biryani, something light…"} />
          {items.length > 0 && (
            <button className="mt-1 min-h-11 text-sm text-soft underline underline-offset-4" disabled={chatting} onClick={genie.newChat}>
              Start a new chat
            </button>
          )}
        </div>
      </div>

      <aside className="-mx-5 hidden overflow-x-hidden overflow-y-auto px-5 pb-6 lg:block">
        {slip ? <Slip slip={slip} /> : <BlankSlip />}
      </aside>
    </main>
  );
}

/** The rules Genie follows in this chat. They come from the profile, and the server enforces them. */
function KnownRules({ profile }: { profile: Profile }) {
  const avoid = [...profile.allergens, ...profile.unverified_allergens].map(plain).join(", ");
  const rules = [
    ["Eats", DIETS[profile.diet]],
    ["Avoids", avoid || "Nothing"],
    ["Usual budget", profile.default_budget ? rupees(profile.default_budget) : "Not set"],
    ["Delivers to", `${profile.locality}, ${profile.city}`],
  ];
  return (
    <div className="mt-6">
      <h2 className="font-display text-2xl leading-tight">Genie already knows</h2>
      <dl className="mt-3 grid gap-2.5">
        {rules.map(([name, value]) => (
          <div key={name} className="rounded-2xl bg-paper px-4 py-2.5">
            <dt className="text-sm text-soft">{name}</dt>
            <dd className="leading-snug font-semibold first-letter:uppercase">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/profile" className="mt-2 inline-grid min-h-11 place-items-center font-semibold underline underline-offset-4">Change these</Link>
    </div>
  );
}

/** An unwritten bill, so the column has something to say before the first dish. */
function BlankSlip() {
  return (
    <div className="slip-shadow">
      <div className="slip p-5">
        <h2 className="text-2xl font-extrabold">Your bill</h2>
        <div aria-hidden className="mt-5 grid gap-4">
          {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
            <div key={width} className="flex justify-between"><span className={`h-3 rounded-full bg-sand ${width}`} /><span className="h-3 w-10 rounded-full bg-sand" /></div>
          ))}
        </div>
        <p className="mt-6 border-t border-dashed border-edge pt-4 text-soft">Empty for now. It fills in here while you talk, and nothing is ordered without your yes.</p>
        <Link href="/#near" className="button-quiet mt-4 grid place-items-center">Or pick a restaurant</Link>
      </div>
    </div>
  );
}
