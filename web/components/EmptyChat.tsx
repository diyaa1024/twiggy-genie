import { DishPicture } from "./DishPicture";
import { GeniePicture } from "./GeniePicture";

const WISHES = [
  { text: "Something spicy under ₹300", dish: "Kathi Roll", cuisine: "", tint: "bg-turmeric/60" },
  { text: "Bhai, light sa lunch mangwa do", dish: "Idli Sambar", cuisine: "", tint: "bg-pista/70" },
  { text: "Masala dosa, extra quick", dish: "Masala Dosa", cuisine: "South Indian", tint: "bg-apricot/60" },
  { text: "Something sweet under ₹200", dish: "Rasmalai", cuisine: "", tint: "bg-brinjal/25" },
];

/** What the chat shows before the first message. Tapping a wish sends it. */
export function EmptyChat({ onSend, busy }: { onSend: (message: string) => void; busy: boolean }) {
  return (
    <div className="text-center">
      <GeniePicture rubs={0} className="mx-auto w-36 sm:w-44" />
      <h1 className="mt-3 font-display text-3xl leading-tight text-balance sm:text-4xl">What do you feel like?</h1>
      <p className="mt-2 text-soft">Genie never orders without your yes.</p>
      <ul className="mt-6 grid gap-3 text-left sm:grid-cols-2">
        {WISHES.map(({ text, dish, cuisine, tint }) => (
          <li key={text}>
            <button disabled={busy} onClick={() => onSend(text)}
              className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left font-semibold transition-transform active:scale-[0.98] ${tint}`}>
              <DishPicture name={dish} cuisine={cuisine} className="w-20 flex-none" />{text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
