import { DishPicture } from "./DishPicture";
import { Rangoli, Spices } from "./Scenery";

const STEPS = [
  { at: "8%", title: "Wish", text: "“Kuch spicy, under ₹300.” Say it the way you’d say it to a friend." },
  { at: "36%", title: "Check", text: "Genie looks through the menus and drops anything that breaks your diet, allergies or budget." },
  { at: "66%", title: "Yes", text: "You see the full bill. Tap once, and it’s on its way." },
];

const vars = (values: Record<string, string>) => values as React.CSSProperties;

/** How Twiggy works, told by a tiffin that packs itself as you scroll. The motion is in landing.css. */
export function Tiffin() {
  return (
    <section aria-labelledby="how" className="tiffin-scene bg-brinjal text-paper">
      <div className="tiffin-pin overflow-hidden">
        <Rangoli className="absolute top-1/2 left-1/2 w-[62rem] max-w-none opacity-10 lg:left-[28%]" />
        <Spices items={[
          { spice: "anise", place: "left-[4%] top-[8%] w-10 lg:w-14", turn: 0 }, { spice: "curry", place: "right-[4%] bottom-[8%] w-12 lg:w-20", turn: 30 },
          { spice: "chilli", place: "left-[3%] bottom-[12%] w-10 lg:w-16", turn: -30 }, { spice: "lemon", place: "right-[5%] top-[7%] w-9 lg:w-14", turn: 0 },
        ]} />
        <div className="relative mx-auto grid h-full max-w-6xl content-center items-center gap-x-14 gap-y-5 px-5 py-8 sm:px-8 lg:grid-cols-2">
          <div className="relative order-2 mx-auto aspect-[10/11] h-[44dvh] lg:order-1 lg:h-[74dvh]">
            <div className="tiffin-drop absolute bottom-[19%] left-[18%] w-[62%]" style={vars({ "--at": "4%", "--tilt": "-40deg" })}><DishPicture name="Pani Puri" className="w-full" /></div>
            <Tier className="absolute bottom-[2%]" />
            <div className="tiffin-drop absolute bottom-[32%] left-[24%] w-[52%]" style={vars({ "--at": "44%", "--tilt": "40deg" })}><DishPicture name="Biryani" cuisine="Biryani" className="w-full" /></div>
            <div className="tiffin-drop absolute inset-x-0 bottom-[26%]" style={vars({ "--at": "28%" })}><Tier /></div>
            <div className="tiffin-drop absolute inset-x-0 bottom-[50%]" style={vars({ "--at": "62%" })}><Lid /></div>
            <p className="tiffin-stamp stamp absolute right-[4%] bottom-[31%] text-[clamp(1.3rem,3.2vw,2.1rem)]!" style={vars({ "--at": "80%" })}>Granted</p>
          </div>
          <div className="order-1 lg:order-2">
            <h2 id="how" className="font-display text-[clamp(2.2rem,5vw,4.2rem)] leading-[1.02] text-balance">Packed in three steps</h2>
            <ol className="mt-4 grid gap-3 lg:mt-9 lg:gap-7">
              {STEPS.map(({ at, title, text }) => (
                <li key={title} className="tiffin-step grid grid-cols-[4.4rem_1fr] items-baseline gap-3 lg:grid-cols-[8rem_1fr]" style={vars({ "--at": at })}>
                  <strong className="font-display text-xl text-turmeric lg:text-3xl">{title}</strong>
                  <span className="max-w-[38ch] leading-snug lg:text-xl">{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tier({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 84" aria-hidden className={`w-full ${className}`}>
      <rect x="14" y="26" width="28" height="34" rx="7" fill="#8E8475" /><rect x="258" y="26" width="28" height="34" rx="7" fill="#8E8475" />
      <path d="M34 12H266L260 68C259 77 252 81 242 81H58C48 81 41 77 40 68Z" fill="#D8CFC0" /><path d="M206 12H266L260 68C259 77 252 81 242 81H196Z" fill="#B9AD9C" />
      <path d="M58 24V66" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".75" /><path d="M41 66H259" stroke="#A3978A" strokeWidth="4" />
      <rect x="26" y="2" width="248" height="16" rx="8" fill="#EFE8DC" /><path d="M38 7H180" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Lid() {
  return (
    <svg viewBox="0 0 300 130" aria-hidden className="w-full">
      <path d="M100 72V36C100 22 110 15 122 15H178C190 15 200 22 200 36V72" stroke="#8E8475" strokeWidth="15" fill="none" /><path d="M118 15H182" stroke="#B26A14" strokeWidth="17" strokeLinecap="round" />
      <path d="M34 114C38 76 84 60 150 60S262 76 266 114Z" fill="#D8CFC0" /><path d="M190 63C236 69 263 86 266 114H214C214 92 206 74 190 63Z" fill="#B9AD9C" /><path d="M66 94C82 82 104 76 128 74" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".8" />
      <rect x="24" y="106" width="252" height="19" rx="9" fill="#EFE8DC" />
    </svg>
  );
}
