import { DosaPicture, KhichdiPicture, LampPicture, Thali } from "./Illustrations";
import { WishBox } from "./WishBox";

const WISHES = [
  { text: "Something spicy under ₹300, in 30 minutes", Picture: DosaPicture },
  { text: "Bhai, light sa lunch mangwa do", Picture: KhichdiPicture },
  { text: "Surprise me with something nice", Picture: LampPicture },
];

export function StartScreen({ onSend }: { onSend: (message: string) => void }) {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <Thali className="mx-auto w-64 max-w-none md:absolute md:-top-2 md:-right-[5vw] md:w-[min(46vw,42rem)]" />
      <div className="relative flex flex-col justify-center px-6 pt-3 pb-6 md:w-[54%] md:flex-1 md:pl-[max(1.5rem,6vw)]">
        <h1 className="mb-6 font-display text-[clamp(2.1rem,5.2vw,4.25rem)] leading-[1.08] font-bold text-balance">
          What do you wish for?
        </h1>
        <WishBox onSend={onSend} busy={false} hint="Dosa, biryani, something light…" />
      </div>
      <div className="relative grid flex-1 bg-sand md:flex-none md:grid-cols-3">
        {WISHES.map(({ text, Picture }) => (
          <button key={text} onClick={() => onSend(text)}
            className="group flex items-center gap-4 px-6 py-3 text-left md:justify-center md:py-5">
            <Picture className="w-20 flex-none transition-transform group-hover:-rotate-6 lg:w-28" />
            <span className="max-w-56 underline-offset-4 group-hover:underline">{text}</span>
          </button>
        ))}
      </div>
    </main>
  );
}
