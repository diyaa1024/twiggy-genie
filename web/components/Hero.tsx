"use client";

import { useState } from "react";
import { Burst, Spark } from "./Burst";
import { CuisinePicture } from "./CuisinePicture";
import { GeniePicture } from "./GeniePicture";
import { WishBox } from "./WishBox";

/** Each slide says one thing Genie does. */
const SLIDES = [
  {
    title: "Make a wish. Eat it.",
    text: "Tell Genie what you feel like, in English or Hinglish. It finds the dish and fills your cart.",
    burst: ["Spicy?", "Done!"],
    food: ["South Indian", "Chinese", "Desserts"],
    colours: "bg-turmeric text-ink",
    disc: "bg-chilli",
  },
  {
    title: "Your food rules stay rules.",
    text: "Veg, Jain, no peanuts, a firm budget. Every dish is checked before it can reach your cart.",
    burst: ["Veg is", "veg!"],
    food: ["Healthy", "North Indian", "Street Food"],
    colours: "bg-leaf text-paper",
    disc: "bg-turmeric",
  },
  {
    title: "Nothing is ordered till you say yes.",
    text: "You see the dishes, the total and the time first. One tap from you, and it’s granted.",
    burst: ["Your", "call!"],
    food: ["Biryani", "Seafood", "South Indian"],
    colours: "bg-chilli text-paper",
    disc: "bg-turmeric",
  },
];

const LAMP_WISHES = [
  "Something spicy under ₹300, in 30 minutes",
  "Bhai, light sa lunch mangwa do",
  "Masala dosa, extra quick",
  "Something sweet under ₹200",
  "Paneer, but not too spicy",
];

// Where each picture sits on the stage, and how far it drifts with the pointer.
const PLACES = [
  { place: "left-[14%] top-[24%] w-[62%]", drift: "14px" },
  { place: "right-[5%] top-[3%] w-[33%]", drift: "-22px" },
  { place: "left-[2%] bottom-[3%] w-[30%]", drift: "26px" },
];

const vars = (values: Record<string, string | number>) => values as React.CSSProperties;

export function Hero({ onSend, busy }: { onSend: (message: string) => void; busy: boolean }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1); // 1 when moving forward, -1 when going back
  const [playing, setPlaying] = useState(true); // moves by itself until someone takes over
  const [rubs, setRubs] = useState(0);
  const slide = SLIDES[index];

  function go(step: number) {
    setDirection(step);
    setIndex((index + step + SLIDES.length) % SLIDES.length);
  }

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
    <section aria-label="What Genie does" onPointerMove={follow} onFocus={() => setPlaying(false)}
      className={`hero overflow-hidden border-b-2 border-ink ${slide.colours}`}>
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 px-4 pt-3 pb-8 sm:px-8 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.08fr_1fr] lg:py-6">
        {/* The stage */}
        <div className="relative mx-auto aspect-[10/9] w-full max-w-[25rem] lg:max-w-[40rem]" style={vars({ "--from": direction })}>
          <div className={`hero-disc absolute top-[6%] left-[24%] h-[88%] w-[56%] rotate-6 rounded-[50%] border-[3px] border-ink ${slide.disc}`} />
          {slide.food.map((cuisine, n) => (
            <div key={`${index}-${n}`} className={`hero-food absolute ${PLACES[n].place}`} style={vars({ "--n": n, "--drift": PLACES[n].drift })}>
              <CuisinePicture cuisine={cuisine} className="w-full" />
            </div>
          ))}
          <div key={index} className="hero-burst absolute top-0 left-0 w-[38%] text-[clamp(1.2rem,5.4vw,1.55rem)] lg:text-[2.35rem]">
            <Burst>{slide.burst[0]}<br />{slide.burst[1]}</Burst>
          </div>
          <Spark n={0} className="top-[2%] left-[48%] w-[6%]" />
          <Spark n={1} className="top-[52%] left-[3%] w-[5%]" />
          <Spark n={2} className="right-[1%] top-[42%] w-[7%]" />
          <button type="button" onClick={rubLamp} className="genie group absolute right-0 bottom-[4%] w-[38%]">
            <GeniePicture rubs={rubs} className="w-full" />
            <span className="absolute top-full left-1/2 w-max -translate-x-1/2 rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-sm lg:text-base font-bold text-ink group-hover:bg-turmeric">Rub the lamp</span>
          </button>
        </div>

        {/* The words */}
        <div className="mt-5 lg:mt-0">
          <div className="lg:min-h-[17rem]">
            <h1 key={index} className="font-display text-[clamp(2.35rem,10.5vw,3.2rem)] leading-[1.04] text-balance lg:text-[clamp(3.4rem,5.3vw,4.9rem)]">
              {slide.title.split(" ").map((word, n) => (
                <span key={n}><span className="hero-word" style={vars({ "--n": n })}>{word}</span> </span>
              ))}
            </h1>
            <p className="mt-3 max-w-[44ch] text-lg leading-snug lg:text-xl">{slide.text}</p>
          </div>
          <div className="mt-5 text-ink">
            {/* A new key puts the lamp's wish in the box. */}
            <WishBox key={rubs} start={rubs > 0 ? LAMP_WISHES[(rubs - 1) % LAMP_WISHES.length] : ""}
              onSend={onSend} busy={busy} hint="What do you wish for?" button="Ask Genie" />
          </div>
          <div className="mt-6 flex items-center gap-4 text-ink">
            <Arrow label="Previous" onClick={() => { setPlaying(false); go(-1); }} path="M20 12H5M11 5l-7 7 7 7" />
            <div className="flex items-center gap-2" aria-hidden>
              {SLIDES.map((_, n) => (
                <span key={n} className={`h-3 overflow-hidden rounded-full border-2 border-ink bg-paper transition-[width] duration-300 ${n === index ? "w-16" : "w-3"}`}>
                  {n === index && (
                    <span key={String(playing)} onAnimationEnd={() => go(1)}
                      className={`block h-full bg-ink ${playing ? "hero-progress" : ""}`} />
                  )}
                </span>
              ))}
            </div>
            <Arrow label="Next" onClick={() => { setPlaying(false); go(1); }} path="M4 12h15M13 5l7 7-7 7" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Arrow({ label, onClick, path }: { label: string; onClick: () => void; path: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="button-quiet grid w-13 place-items-center px-0!">
      <svg viewBox="0 0 24 24" aria-hidden className="w-6"><path d={path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}
