"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveWish } from "@/lib/chatLog";
import { CuisinePicture } from "./CuisinePicture";
import { GeniePicture } from "./GeniePicture";
import { Hero } from "./Hero";
import { Logo } from "./Logo";
import { Tiffin } from "./Tiffin";

const CUISINES = ["South Indian", "Biryani", "Chinese", "Street Food", "North Indian", "Seafood", "Healthy", "Desserts"];

/** What people see before they have an account. */
export function Landing() {
  const router = useRouter();

  function wish(message: string) {
    saveWish(message); // the home page sends it once there is an account
    router.push("/signup");
  }

  return (
    <>
      <div aria-hidden className="curtain"><Logo className="text-[clamp(2.6rem,13vw,9rem)]" /></div>
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b-2 border-ink bg-cream px-4 sm:px-8">
        <Logo className="text-[1.55rem] sm:text-[2.1rem]" />
        <nav aria-label="Main" className="flex items-center gap-4 sm:gap-6">
          <a href="#how" className="hidden min-h-11 items-center font-semibold underline-offset-4 hover:underline sm:flex">How it works</a>
          <Link href="/login" className="flex min-h-11 items-center font-semibold whitespace-nowrap underline-offset-4 hover:underline">Log in</Link>
          <Link href="/signup" className="button-quiet grid place-items-center whitespace-nowrap">Sign up</Link>
        </nav>
      </header>
      <main>
        <Hero onSend={wish} busy={false} />
        <Tiffin />
        <section className="overflow-hidden border-y-2 border-ink bg-turmeric py-12 lg:py-16">
          <h2 className="px-4 text-center font-display text-[clamp(2.1rem,5vw,3.8rem)] leading-tight text-balance">Dosa mood? Biryani mood?</h2>
          <div className="passing-row mt-8 flex">
            {/* The row is there twice, so the loop has no gap. */}
            <ul className="passing flex flex-none">
              {[...CUISINES, ...CUISINES].map((cuisine, n) => (
                <li key={n} aria-hidden={n >= CUISINES.length} className="w-44 flex-none text-center text-lg font-bold sm:w-56">
                  <CuisinePicture cuisine={cuisine} className="mx-auto mb-2 h-24 sm:h-32" />
                  {cuisine}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="mx-auto grid max-w-5xl items-center gap-6 px-4 py-14 sm:px-8 md:grid-cols-[1fr_17rem] lg:py-20">
          <div>
            <h2 className="font-display text-[clamp(2.3rem,6vw,4.4rem)] leading-[1.05] text-balance">Hungry? Your wish is waiting.</h2>
            <p className="mt-3 mb-6 max-w-[44ch] text-lg">Tell Genie your diet, allergies and budget once. After that, just wish.</p>
            <Link href="/signup" className="button-main inline-grid place-items-center text-lg">Create an account</Link>
          </div>
          <GeniePicture rubs={0} className="mx-auto w-52 md:w-full" />
        </section>
      </main>
    </>
  );
}
