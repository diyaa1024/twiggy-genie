"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readWish } from "@/lib/chatLog";
import { DishPicture } from "./DishPicture";
import { GeniePicture } from "./GeniePicture";
import { Logo } from "./Logo";
import { Rangoli } from "./Scenery";

const neverChanges = () => () => {};

/** The frame around login and sign-up: a form on the left, Genie on the right. */
export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  // The server has no sessionStorage, so it draws the page without a wish.
  const wish = useSyncExternalStore(neverChanges, readWish, () => null);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,42%)]">
      <main className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/" className="inline-block"><Logo className="text-[2.4rem]" /></Link>
        <h1 className="mt-8 mb-6 font-display text-[2.6rem] leading-[1.08] text-balance">{title}</h1>
        {wish && <p className="mb-6 rounded-2xl bg-turmeric px-4 py-3">Genie is holding your wish: <strong>{wish}</strong></p>}
        {children}
      </main>
      <aside aria-hidden className="sticky top-0 hidden h-dvh place-items-center overflow-hidden bg-turmeric lg:grid">
        <Rangoli className="absolute top-1/2 left-1/2 w-[70rem] max-w-none text-paper opacity-55" />
        <DishPicture name="Masala Dosa" cuisine="South Indian" className="absolute top-[6%] left-[6%] w-[44%]" />
        <DishPicture name="Pani Puri" className="absolute top-[10%] -right-[6%] w-[42%]" />
        <DishPicture name="Biryani" cuisine="Biryani" className="absolute bottom-[4%] -left-[6%] w-[46%]" />
        <DishPicture name="Rasmalai" className="absolute right-[2%] bottom-[6%] w-[36%]" />
        <GeniePicture rubs={0} className="relative w-[44%]" />
      </aside>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message ? <p role="alert" className="text-chilli">{message}</p> : null;
}
