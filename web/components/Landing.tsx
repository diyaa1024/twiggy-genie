"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveWish } from "@/lib/chatLog";
import { DishPicture } from "./DishPicture";
import { GeniePicture } from "./GeniePicture";
import { Hero } from "./Hero";
import { Logo } from "./Logo";
import { RulesDemo } from "./RulesDemo";
import { Rangoli } from "./Scenery";
import { Tiffin } from "./Tiffin";
import { VisitorBar } from "./TopBar";

const ROWS = [
  [["Biryani", "Biryani"], ["Pani Puri"], ["Paneer Tikka"], ["Hakka Noodles", "Chinese"], ["Fruit Custard"], ["Aloo Paratha"], ["Fish Fry", "Seafood"], ["Peanut Chikki"]],
  [["Bhel Puri"], ["Butter Chicken"], ["Brownie"], ["Masala Dosa", "South Indian"], ["Fried Rice"], ["Vada Pav", "Street Food"], ["Khichdi"], ["Gulab Jamun", "Desserts"]],
];

/** What people see before they have an account. */
export function Landing() {
  const router = useRouter();

  function wish(message: string) {
    saveWish(message); // the home page sends it once there is an account
    router.push("/signup");
  }

  return (
    <main>
      <div aria-hidden className="curtain"><Logo className="text-[clamp(4rem,15vw,10rem)]" /></div>
      <Hero bar={<VisitorBar />} onSend={wish} busy={false} />
      <RulesDemo />
      <Tiffin />
      <section aria-labelledby="wall" className="overflow-hidden bg-sand pb-16 lg:pb-24">
        <div aria-hidden className="awning" />
        <h2 id="wall" className="px-4 pt-14 text-center font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[1.02] text-balance">Dosa mood? Biryani mood?</h2>
        {ROWS.map((row, n) => (
          <div key={n} className="passing-row mt-8 flex">
            {/* Each row is there twice, so the loop has no gap. */}
            <ul className={`passing flex flex-none ${n === 1 ? "passing-back" : ""}`}>
              {[...row, ...row].map(([name, cuisine], place) => (
                <li key={place} aria-hidden={place >= row.length} className="mr-4 w-48 flex-none rounded-3xl bg-paper p-4 text-center font-semibold sm:w-60">
                  <DishPicture name={name} cuisine={cuisine} className="mx-auto mb-2 h-28 max-w-full sm:h-36" />{name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="relative overflow-hidden bg-turmeric">
        <Rangoli className="absolute top-1/2 left-1/2 w-[60rem] max-w-none text-paper opacity-55 md:left-[78%]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 py-16 sm:px-8 md:grid-cols-[1fr_20rem] lg:py-24">
          <div>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5rem)] leading-[1.0] text-balance">Hungry? Your wish is waiting.</h2>
            <p className="mt-4 mb-7 max-w-[42ch] text-xl">Tell Genie your diet, allergies and budget once. After that, just wish.</p>
            <Link href="/signup" className="button-dark min-h-14! px-7! text-lg">Create an account</Link>
          </div>
          <GeniePicture rubs={0} className="mx-auto w-56 md:w-full" />
        </div>
      </section>
    </main>
  );
}
