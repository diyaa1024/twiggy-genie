import { CuisinePicture } from "./CuisinePicture";

const STEPS = [
  { at: "8%", title: "Wish", text: "“Kuch spicy, under ₹300.” Say it the way you’d say it to a friend." },
  { at: "36%", title: "Check", text: "Genie looks through the menus and drops anything that breaks your diet, allergies or budget." },
  { at: "66%", title: "Yes", text: "You see the full bill. Tap once, and it’s on its way." },
];

const vars = (values: Record<string, string>) => values as React.CSSProperties;

/** How Twiggy works, told by a tiffin that packs itself as you scroll. The motion is in landing.css. */
export function Tiffin() {
  return (
    <section aria-labelledby="how" className="tiffin-scene bg-chilli text-paper">
      <div className="tiffin-pin mx-auto grid max-w-6xl content-center items-center gap-x-12 gap-y-4 overflow-hidden px-4 py-8 sm:px-8 lg:grid-cols-2">
        <div className="relative order-2 mx-auto aspect-[10/11] h-[46dvh] lg:order-1 lg:h-[70dvh]">
          <div className="tiffin-drop absolute bottom-[19%] left-[18%] w-[62%]" style={vars({ "--at": "4%", "--tilt": "-40deg" })}>
            <CuisinePicture cuisine="Chinese" className="w-full" />
          </div>
          <Tier className="absolute bottom-[2%]" colour="#F9BE3C" />
          <div className="tiffin-drop absolute bottom-[37%] left-[20%] w-[60%]" style={vars({ "--at": "44%", "--tilt": "40deg" })}>
            <CuisinePicture cuisine="Biryani" className="w-full" />
          </div>
          <div className="tiffin-drop absolute inset-x-0 bottom-[26%]" style={vars({ "--at": "28%" })}><Tier colour="#fffdf8" /></div>
          <div className="tiffin-drop absolute inset-x-0 bottom-[50%]" style={vars({ "--at": "62%" })}><Lid /></div>
          <p className="tiffin-stamp stamp absolute right-[2%] bottom-[30%] text-[clamp(1.6rem,4vw,2.6rem)]!" style={vars({ "--at": "80%" })}>Granted</p>
        </div>
        <div className="order-1 lg:order-2">
          <h2 id="how" className="font-display text-[clamp(2.1rem,5vw,3.8rem)] leading-tight">Packed in three steps</h2>
          <ol className="mt-3 grid gap-3 lg:mt-8 lg:gap-7">
            {STEPS.map(({ at, title, text }) => (
              <li key={title} className="tiffin-step grid grid-cols-[5.4rem_1fr] items-baseline gap-3 lg:grid-cols-[8.5rem_1fr]" style={vars({ "--at": at })}>
                <strong className="font-display text-2xl font-normal text-turmeric lg:text-4xl">{title}</strong>
                <span className="max-w-[40ch] leading-snug lg:text-xl">{text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Tier({ colour, className = "" }: { colour: string; className?: string }) {
  return (
    <svg viewBox="0 0 300 84" aria-hidden className={`w-full ${className}`}>
      <g stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round">
        <path d="M36 14H264L258 66C257 76 250 80 240 80H60C50 80 43 76 42 66Z" fill={colour} />
        <rect x="28" y="4" width="244" height="16" rx="8" fill="#E6DDD0" />
        <rect x="14" y="26" width="24" height="32" rx="6" fill="#B9AD9C" /><rect x="262" y="26" width="24" height="32" rx="6" fill="#B9AD9C" />
      </g>
      <path d="M62 34H150" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

function Lid() {
  return (
    <svg viewBox="0 0 300 130" aria-hidden className="w-full">
      <g stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round">
        <path d="M92 70V34C92 16 104 8 120 8H180C196 8 208 16 208 34V70H190V38C190 30 186 26 178 26H122C114 26 110 30 110 38V70Z" fill="#B9AD9C" />
        <path d="M36 112C40 76 84 62 150 62S260 76 264 112Z" fill="#E8871E" />
        <rect x="26" y="106" width="248" height="18" rx="9" fill="#E6DDD0" />
      </g>
      <path d="M72 92C88 82 112 78 138 77" stroke="#F9D68A" strokeWidth="7" strokeLinecap="round" fill="none" />
    </svg>
  );
}
