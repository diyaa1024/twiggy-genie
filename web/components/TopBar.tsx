"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useSite } from "@/lib/site";
import { itemsIn } from "@/lib/useGenie";
import { Logo } from "./Logo";

type Props = { left: React.ReactNode; right: React.ReactNode; phoneLeft: React.ReactNode; phoneRight: React.ReactNode };

/** The logo in the exact middle, with links on both sides of it. */
function TopBar({ left, right, phoneLeft, phoneRight }: Props) {
  return (
    <header className="relative grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 sm:h-20 sm:gap-12">
      <div className="sm:hidden">{phoneLeft}</div>
      <nav aria-label="Main" className="hidden items-center justify-end gap-10 sm:flex">{left}</nav>
      <Link href="/"><Logo className="text-[2rem] sm:text-[2.7rem]" /></Link>
      <nav aria-label="Account" className="hidden items-center gap-10 sm:flex">{right}</nav>
      <div className="justify-self-end sm:hidden">{phoneRight}</div>
    </header>
  );
}

function BarLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname() === href;
  return (
    <Link href={href} aria-current={here ? "page" : undefined} className="bar-link grid min-h-11 place-items-center font-semibold whitespace-nowrap">
      <span>{children}</span>
    </Link>
  );
}

export function VisitorBar() {
  return (
    <TopBar
      left={<><BarLink href="/#how">How it works</BarLink><BarLink href="/#dishes">Dishes</BarLink></>}
      right={<><BarLink href="/login">Log in</BarLink><Link href="/signup" className="button-dark">Sign up</Link></>}
      phoneLeft={<BarLink href="/login"><span className="pl-2">Log in</span></BarLink>}
      phoneRight={<Link href="/signup" className="button-dark">Sign up</Link>}
    />
  );
}

export function SiteBar() {
  const { genie } = useSite();
  const [menuOpen, setMenuOpen] = useState(false);
  const count = itemsIn(genie.slip).reduce((sum, item) => sum + item.quantity, 0);
  // The key replays the hop whenever the number changes.
  const cart = <Link key={count} href="/cart" className={`button-dark ${count > 0 ? "cart-hop" : ""}`}>Cart{count > 0 && ` (${count})`}</Link>;
  return (
    <TopBar
      left={<><BarLink href="/chat">Ask Genie</BarLink><BarLink href="/orders">Orders</BarLink></>}
      right={<><BarLink href="/profile">Profile</BarLink>{cart}</>}
      phoneLeft={
        <>
          <button className="min-h-11 px-2 font-semibold" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "Close" : "Menu"}</button>
          {menuOpen && (
            <nav id="menu" aria-label="Main" onClick={() => setMenuOpen(false)} className="menu-drop absolute inset-x-2 top-16 z-20 grid gap-1 rounded-2xl bg-paper p-3 text-xl shadow-xl">
              <BarLink href="/chat">Ask Genie</BarLink><BarLink href="/orders">Orders</BarLink><BarLink href="/profile">Profile</BarLink>
            </nav>
          )}
        </>
      }
      phoneRight={cart}
    />
  );
}
