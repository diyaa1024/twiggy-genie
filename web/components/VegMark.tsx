const MARKS = {
  veg: { label: "Vegetarian", border: "border-leaf", dot: "bg-leaf" },
  egg: { label: "Contains egg", border: "border-saffron", dot: "bg-saffron" },
  nonveg: { label: "Not vegetarian", border: "border-chilli", dot: "bg-chilli" },
};

/** The square-and-dot mark printed on food in India. */
export function VegMark({ type }: { type: keyof typeof MARKS }) {
  const { label, border, dot } = MARKS[type];
  return (
    <span role="img" aria-label={label} className={`mt-1.5 grid size-3.5 flex-none place-items-center border-[1.5px] ${border}`}>
      <span className={`size-1.5 rounded-full ${dot}`} />
    </span>
  );
}
