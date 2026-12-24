import { DishPicture } from "./DishPicture";
import { GeniePicture } from "./GeniePicture";

const WISHES = [
  { text: "Something spicy under ₹300", dish: "Kathi Roll", cuisine: "", tint: "bg-turmeric" },
  { text: "Bhai, light sa lunch mangwa do", dish: "Idli Sambar", cuisine: "", tint: "bg-pista" },
  { text: "Masala dosa, extra quick", dish: "Masala Dosa", cuisine: "South Indian", tint: "bg-apricot" },
  { text: "Something sweet under ₹200", dish: "Rasmalai", cuisine: "", tint: "bg-apricot" },
  { text: "Paneer, but not too spicy", dish: "Paneer Tikka", cuisine: "", tint: "bg-turmeric" },
  { text: "Noodles for two under ₹700", dish: "Hakka Noodles", cuisine: "Chinese", tint: "bg-pista" },
];

/** What the chat shows before the first message: wishes that fill the space. Tapping one sends it. */
export function EmptyChat({ onSend, busy }: { onSend: (message: string) => void; busy: boolean }) {
  return (
    <div className="flex min-h-full flex-col">
      <GeniePicture rubs={0} className="mx-auto w-28 xl:hidden" />
      <h1 className="text-center font-display text-[clamp(1.9rem,3vw,3rem)] leading-tight text-balance xl:text-left">What do you feel like?</h1>
      <p className="mt-1 text-center text-lg text-soft xl:text-left">Tap a wish, or type your own below.</p>
      <ul className="mt-5 grid flex-1 auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4 2xl:grid-cols-3">
        {WISHES.map(({ text, dish, cuisine, tint }) => (
          <li key={text}>
            <button disabled={busy} onClick={() => onSend(text)}
              className={`group flex size-full items-center gap-4 rounded-3xl p-3 text-left text-lg leading-snug font-bold transition-transform active:scale-[0.98] sm:min-h-44 sm:flex-col sm:items-start sm:justify-between sm:p-5 ${tint}`}>
              <DishPicture name={dish} cuisine={cuisine} className="w-20 flex-none transition-transform duration-300 ease-quick group-hover:scale-105 group-hover:-rotate-3 sm:h-[clamp(6rem,17vh,12rem)] sm:w-auto sm:self-end" />
              <span className="text-balance">{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
