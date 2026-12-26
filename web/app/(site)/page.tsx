"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { CuisinePicture } from "@/components/CuisinePicture";
import { Hero } from "@/components/Hero";
import { RestaurantCard } from "@/components/RestaurantCard";
import { SiteBar } from "@/components/TopBar";
import { foodRules, useSite } from "@/lib/site";
import { getRestaurants, plainError } from "@/lib/api";
import { takeWish } from "@/lib/chatLog";
import type { Restaurant } from "@/lib/types";
import { isActive } from "@/lib/useGenie";

export default function HomePage() {
  const router = useRouter();
  const { profile, genie } = useSite();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Restaurant[] | null>(null);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true; // an older, slower search must not replace a newer one
    getRestaurants(query)
      .then((restaurants) => {
        if (!current) return;
        setFound(restaurants);
        // Not every city has every cuisine, so offer only those the full list has.
        if (!query) setCuisines([...new Set(restaurants.map((restaurant) => restaurant.cuisine))].sort());
        setError(null);
      })
      .catch((problem) => current && setError(plainError(problem)));
    return () => {
      current = false;
    };
  }, [query]);

  const { send } = genie;
  function ask(message: string) {
    void send(message);
    router.push("/chat");
  }

  // Someone made a wish on the landing page and then signed up. Grant it now.
  const askWaitingWish = useEffectEvent(() => {
    const wish = takeWish();
    if (wish) ask(wish);
  });
  useEffect(() => askWaitingWish(), []);

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(String(new FormData(event.currentTarget).get("query")).trim());
  }

  const order = genie.slip?.kind === "order" && isActive(genie.slip.order) ? genie.slip.order : null;
  return (
    <main>
      {order && (
        <Link href="/cart" className="block bg-paper px-4 py-3 underline-offset-4 hover:underline sm:px-8">
          Your order from <strong>{order.restaurant_name}</strong> is on its way. Track it
        </Link>
      )}
      <Hero bar={<SiteBar />} onSend={ask} busy={genie.chatting} />

      <section aria-labelledby="near" className="page pt-10 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="near" className="scroll-mt-6 font-display text-4xl leading-tight">Restaurants for you</h2>
            <p className="mt-1 text-soft">
              Delivering to {profile.locality}, {profile.city}. {foodRules(profile)}.{" "}
              <Link href="/profile" className="text-ink underline underline-offset-4">Change</Link>
            </p>
          </div>
          {/* The key refills the box when a cuisine is chosen below. */}
          <form key={query} onSubmit={search} role="search" className="flex w-full gap-2.5 sm:w-96">
            <input name="query" defaultValue={query} aria-label="Search dishes" placeholder="Search a dish, like dosa" maxLength={100} className="field" />
            <button className="button-quiet">Search</button>
          </form>
        </div>

        <div className="-mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {cuisines.map((cuisine) => {
            const chosen = query === cuisine;
            return (
              <button key={cuisine} aria-pressed={chosen} onClick={() => setQuery(chosen ? "" : cuisine)}
                className={`group w-28 flex-none rounded-3xl px-2 py-3 font-semibold transition-colors sm:w-36 sm:flex-1 sm:py-4 ${chosen ? "bg-turmeric" : "bg-sand hover:bg-turmeric/60"}`}>
                <CuisinePicture cuisine={cuisine} className="mx-auto mb-2 h-16 transition-transform duration-200 ease-pop group-hover:-rotate-6 group-hover:scale-110" />
                {cuisine}
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="mt-8 text-chilli">{error}</p>}
        {!found && !error && <p className="mt-8 text-soft">Finding restaurants…</p>}
        {found?.length === 0 && (
          <p className="mt-8">
            Nothing safe for you matches “{query}”.{" "}
            <button className="min-h-11 underline underline-offset-4" onClick={() => setQuery("")}>Show every restaurant</button>
          </p>
        )}
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-5">
          {found?.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)}
        </ul>
      </section>
    </main>
  );
}
