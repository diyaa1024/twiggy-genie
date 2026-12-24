"use client";

import { useState } from "react";
import { DishPicture } from "./DishPicture";
import { GeniePicture } from "./GeniePicture";
import { Rangoli, Spices } from "./Scenery";
import { WishBox } from "./WishBox";

/** Each slide says one thing Genie does, on its own coloured table with its own food. */
const SLIDES = [
  {
    title: "Make a wish. Eat it.",
    text: "Tell Genie what you feel like, in English or Hinglish. It finds the dish and fills your cart.",
    food: [["Masala Dosa", "South Indian"], ["Hakka Noodles", "Chinese"], ["Pani Puri"], ["Gulab Jamun", "Desserts"], ["Kathi Roll"], ["Idli Sambar"]],
    table: "bg-turmeric",
    frame: "bg-chilli",
    card: { title: "Mysore Masala Dosa", line: "₹272, in 21 minutes", mark: "✓", note: "Under ₹300" },
  },
  {
    title: "Your food rules stay rules.",
    text: "Veg, Jain, no peanuts, a firm budget. Every dish is checked before it can reach your cart.",
    food: [["Veg Thali"], ["Paneer Tikka"], ["Quinoa Salad", "Healthy"], ["Rasmalai"], ["Medu Vada"], ["Bhel"]],
    table: "bg-pista",
    frame: "bg-leaf",
    card: { title: "Lemon Rice", line: "Contains peanut", mark: "✕", note: "Left out for you" },
  },
  {
    title: "Nothing is ordered till you say yes.",
    text: "You see the dishes, the total and the time first. One tap from you, and it’s on its way.",
    food: [["Biryani", "Biryani"], ["Prawn Curry"], ["Butter Chicken"], ["Fruit Custard"], ["Aloo Paratha"], ["Brownie"]],
    table: "bg-apricot",
    frame: "bg-brinjal",
    card: { title: "Total ₹272", line: "Waiting for you", mark: "?", note: "Shall I place it?" },
  },
];

const LAMP_WISHES = [
  "Something spicy under ₹300, in 30 minutes",
  "Bhai, light sa lunch mangwa do",
  "Masala dosa, extra quick",
  "Something sweet under ₹200",
  "Paneer, but not too spicy",
];

// Where the dishes sit around the table. `from` is the side they slide in from.
// `drift` is how far they move with the pointer. On phones only the first three fit.
const PLACES = [
  { from: -1, drift: "16px", place: "-left-[13%] top-[4.2rem] w-[50%] lg:-left-[2%] lg:top-[12%] lg:w-[min(25%,44vh)]" },
  { from: 1, drift: "-20px", place: "-right-[12%] top-[4.6rem] w-[46%] lg:-right-[2%] lg:top-[11%] lg:w-[min(24%,42vh)]" },
  { from: -1, drift: "-14px", place: "-left-[8%] bottom-[1.2rem] w-[52%] lg:-left-[1%] lg:bottom-[1%] lg:w-[min(24%,42vh)]" },
  { from: -1, drift: "28px", place: "hidden lg:block lg:left-[3%] lg:top-[46%] lg:w-[min(13%,23vh)]" },
  { from: 1, drift: "24px", place: "hidden lg:block lg:right-[19%] lg:-bottom-[3%] lg:w-[min(14%,25vh)]" },
  { from: -1, drift: "20px", place: "hidden lg:block lg:left-[23%] lg:-bottom-[4%] lg:w-[min(13%,23vh)]" },
];

const vars = (values: Record<string, string | number>) => values as React.CSSProperties;

type Props = { bar: React.ReactNode; onSend: (message: string) => void; busy: boolean };

export function Hero({ bar, onSend, busy }: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true); // moves by itself until someone takes over
  const [rubs, setRubs] = useState(0);
  const slide = SLIDES[index];

  const go = (step: number) => setIndex((index + step + SLIDES.length) % SLIDES.length);

  function rubLamp() {
    setPlaying(false);
    setRubs(rubs + 1);
  }

  function follow(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const { style, clientWidth, clientHeight } = event.currentTarget;
    style.setProperty("--mx", String((event.clientX / clientWidth) * 2 - 1));
    style.setProperty("--my", String((event.clientY / clientHeight) * 2 - 1));
  }

  return (
    <div className={`hero-frame p-2 sm:p-4 ${slide.frame}`}>
      <div onPointerMove={follow} onFocus={() => setPlaying(false)}
        className={`hero relative flex flex-col overflow-hidden rounded-[1.6rem] sm:rounded-[2.2rem] lg:h-[max(41rem,calc(100dvh-2rem))] ${slide.table}`}>
        <Rangoli className="absolute top-1/2 left-1/2 w-[62rem] max-w-none text-paper opacity-55 lg:w-[max(70rem,82vw)]" />
        <Spices items={[
          { spice: "chilli", place: "left-[39%] top-[5.6rem] w-10 lg:left-[25%] lg:top-[15%] lg:w-14", turn: 20 },
          { spice: "curry", place: "right-[36%] top-[8.4rem] w-9 lg:right-[24%] lg:top-[14%] lg:w-16", turn: -14 },
          { spice: "lemon", place: "right-[2%] top-[14rem] w-8 lg:right-[5%] lg:top-[45%] lg:w-14", turn: 10 },
          { spice: "anise", place: "left-[3%] top-[14.4rem] w-7 lg:left-[20%] lg:top-[62%] lg:w-12", turn: 0 },
          { spice: "onion", place: "hidden lg:block lg:left-[19%] lg:top-[44%] lg:w-11", turn: 0 },
          { spice: "tomato", place: "hidden lg:block lg:right-[23%] lg:top-[66%] lg:w-12", turn: 24 },
          { spice: "peanut", place: "hidden lg:block lg:right-[20%] lg:top-[34%] lg:w-9", turn: 40 },
          { spice: "chilli", place: "left-[47%] bottom-[3.5rem] w-9 lg:left-[41%] lg:bottom-[4%] lg:w-11", turn: 150 },
        ]} />

        {slide.food.map(([name, cuisine], n) => (
          <div key={name} className={`hero-food absolute aspect-[4/3] ${PLACES[n].place}`} style={vars({ "--n": n, "--from": PLACES[n].from, "--drift": PLACES[n].drift })}>
            <DishPicture name={name} cuisine={cuisine} className="size-full" />
          </div>
        ))}

        <div key={`card-${index}`} aria-hidden className="hero-food absolute top-[45%] right-[2.5%] hidden lg:block" style={vars({ "--n": 6, "--from": 1, "--drift": "-30px" })}>
          <div className="w-60 rotate-2 rounded-2xl bg-paper p-4 shadow-xl">
            <strong className="block text-lg leading-tight">{slide.card.title}</strong>
            <span className="text-soft">{slide.card.line}</span>
            <span className="mt-2 flex items-center gap-2 border-t border-dashed border-edge pt-2 font-semibold">
              <span className={`grid size-6 place-items-center rounded-full text-sm text-paper ${slide.card.mark === "✕" ? "bg-chilli" : "bg-leaf"}`}>{slide.card.mark}</span>{slide.card.note}
            </span>
          </div>
        </div>

        <button type="button" onClick={rubLamp} className="genie group absolute right-[3%] bottom-[2.6rem] w-[33%] lg:right-[3%] lg:bottom-[5%] lg:w-[min(14%,26vh)]">
          <GeniePicture rubs={rubs} className="w-full" />
          <span className="absolute top-full left-1/2 w-max -translate-x-1/2 rounded-full bg-paper px-3 py-1 text-sm font-semibold shadow-md group-hover:bg-ink group-hover:text-paper">Rub the lamp</span>
        </button>

        <div className="relative z-10">{bar}</div>
        <div className="relative mx-auto flex w-full flex-1 flex-col items-center justify-center px-5 pt-[10.5rem] pb-[13.5rem] text-center lg:max-w-[50%] lg:px-0 lg:pt-0 lg:pb-[11vh]">
          {/* Room for three lines, so the box below stays put when the title changes. */}
          <h1 key={index} className="grid min-h-[3em] content-end font-display text-[clamp(2.5rem,11vw,3.4rem)] leading-[1.0] lg:text-[clamp(3.2rem,min(5.6vw,10.5vh),6.4rem)]">
            <span className="text-balance">
              {slide.title.split(" ").map((word, n) => (
                <span key={n}><span className="hero-word" style={vars({ "--n": n })}>{word}</span> </span>
              ))}
            </span>
          </h1>
          <p className="mt-4 max-w-[42ch] text-lg leading-snug lg:text-xl">{slide.text}</p>
          <div className="mt-6 w-full max-w-xl">
            {/* A new key puts the lamp's wish in the box. */}
            <WishBox key={rubs} start={rubs > 0 ? LAMP_WISHES[(rubs - 1) % LAMP_WISHES.length] : ""}
              onSend={onSend} busy={busy} hint="What do you wish for?" button="Ask Genie" />
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Arrow label="Previous" path="M20 12H5M11 5l-7 7 7 7" onClick={() => { setPlaying(false); go(-1); }} />
            <div className="flex items-center gap-2" aria-hidden>
              {SLIDES.map((_, n) => (
                <span key={n} className={`h-2 overflow-hidden rounded-full bg-ink/25 transition-[width] duration-300 ${n === index ? "w-14" : "w-2"}`}>
                  {n === index && <span key={String(playing)} onAnimationEnd={() => go(1)} className={`block h-full bg-ink ${playing ? "hero-progress" : ""}`} />}
                </span>
              ))}
            </div>
            <Arrow label="Next" path="M4 12h15M13 5l7 7-7 7" onClick={() => { setPlaying(false); go(1); }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Arrow({ label, onClick, path }: { label: string; onClick: () => void; path: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-11 place-items-center rounded-full transition-transform hover:bg-paper active:scale-95">
      <svg viewBox="0 0 24 24" aria-hidden className="w-5"><path d={path} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}
