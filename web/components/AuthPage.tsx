"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readWish } from "@/lib/chatLog";
import { GeniePicture } from "./GeniePicture";
import { Thali } from "./Illustrations";
import { Logo } from "./Logo";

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
        {wish && <p className="mb-6 rounded-xl border-2 border-ink bg-turmeric px-4 py-3">Genie is holding your wish: <strong>{wish}</strong></p>}
        {children}
      </main>
      <aside aria-hidden className="sticky top-0 hidden h-dvh place-items-center overflow-hidden border-l-2 border-ink bg-turmeric lg:grid">
        <Thali className="absolute w-[125%] max-w-none" />
        <GeniePicture rubs={0} className="relative w-[58%]" />
      </aside>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message ? <p role="alert" className="text-chilli">{message}</p> : null;
}
