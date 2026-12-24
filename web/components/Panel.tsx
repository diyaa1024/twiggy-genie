import { DishPicture } from "./DishPicture";
import { Rangoli, Spices } from "./Scenery";

type Food = [name: string, cuisine?: string];
type PanelProps = { tint: string; className?: string; children: React.ReactNode };

/** A coloured table with a rangoli on it, like the landing page. Every inner page has one. */
export function Panel({ tint, className = "", children }: PanelProps) {
  return (
    <div className={`relative isolate overflow-hidden rounded-[2rem] ${tint} ${className}`}>
      <Rangoli className="absolute top-1/2 left-(--rangoli-at,72%) -z-10 w-[46rem] max-w-none text-paper opacity-60" />
      {children}
    </div>
  );
}

type BannerProps = { title: string; tint: string; food: Food[]; children: React.ReactNode };

/** The top of a page: its title on the left and food along the right. */
export function Banner({ title, tint, food, children }: BannerProps) {
  return (
    <Panel tint={tint} className="flex min-h-48 items-center justify-between gap-8 px-6 py-7 sm:px-10">
      <Spices items={[
        { spice: "chilli", place: "right-[4%] top-[8%] w-8 -z-10 hidden sm:block", turn: 30 },
        { spice: "anise", place: "left-[38%] bottom-[10%] w-9 -z-10 hidden lg:block", turn: 0 },
        { spice: "curry", place: "left-[43%] top-[10%] w-11 -z-10 hidden lg:block", turn: -14 },
      ]} />
      <div>
        <h1 className="font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02] text-balance">{title}</h1>
        <div className="mt-3 text-lg">{children}</div>
      </div>
      <div className="hidden flex-none items-center gap-4 md:flex">
        {food.map(([name, cuisine], n) => (
          <DishPicture key={name} name={name} cuisine={cuisine} className={`h-32 xl:h-40 ${n === 0 ? "" : "hidden lg:block"} ${n > 2 ? "lg:hidden 2xl:block" : ""}`} />
        ))}
      </div>
    </Panel>
  );
}
