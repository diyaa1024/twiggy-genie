import { DosaPicture, KhichdiPicture, LampPicture, Thali } from "./Illustrations";
import { WishBox } from "./WishBox";

const WISHES = [
  { text: "Something spicy under ₹300, in 30 minutes", Picture: DosaPicture },
  { text: "Bhai, light sa lunch mangwa do", Picture: KhichdiPicture },
  { text: "Surprise me with something nice", Picture: LampPicture },
];

/** The top of the home page: tell Genie what you want, instead of browsing. */
export function Hero({ onSend, busy }: { onSend: (message: string) => void; busy: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <Thali className="mx-auto mt-4 w-56 max-w-none md:absolute md:-top-10 md:-right-[4vw] md:mt-0 md:w-[min(44vw,36rem)]" />
      <div className="relative px-4 pt-4 pb-8 sm:px-8 md:w-[56%] md:py-20 xl:pl-[6vw]">
        <h1 className="font-display text-[clamp(2.1rem,5vw,4rem)] leading-[1.08] font-bold text-balance">What do you wish for?</h1>
        <p className="mt-3 mb-6 max-w-[46ch] text-soft">Say it in your own words. Genie finds a dish that is safe for you, and orders only after you say yes.</p>
        <WishBox onSend={onSend} busy={busy} hint="Dosa, biryani, something light…" button="Ask Genie" />
      </div>
      <div className="relative grid bg-sand md:grid-cols-3">
        {WISHES.map(({ text, Picture }) => (
          <button key={text} disabled={busy} onClick={() => onSend(text)}
            className="group flex items-center gap-4 px-4 py-3 text-left sm:px-8 md:justify-center md:py-4">
            <Picture className="w-20 flex-none transition-transform group-hover:-rotate-6 lg:w-24" />
            <span className="max-w-56 underline-offset-4 group-hover:underline">{text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
