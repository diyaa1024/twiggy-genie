import { MAX_QUANTITY } from "@/lib/format";

type Props = { name: string; quantity: number; busy: boolean; onChange: (quantity: number) => void };

export function QuantityButtons({ name, quantity, busy, onChange }: Props) {
  const style = "size-11 rounded-lg border-2 border-ink bg-paper text-lg font-bold hover:bg-turmeric active:scale-95 transition-transform disabled:opacity-50";
  return (
    <span className="flex items-center gap-1">
      <button className={style} disabled={busy} aria-label={`One fewer ${name}`} onClick={() => onChange(quantity - 1)}>−</button>
      <output className="w-8 text-center">{quantity}</output>
      <button className={style} disabled={busy || quantity >= MAX_QUANTITY} aria-label={`One more ${name}`} onClick={() => onChange(quantity + 1)}>+</button>
    </span>
  );
}
