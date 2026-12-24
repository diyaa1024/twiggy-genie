// The moving background: a rangoli and loose spices. Decorative, so hidden from screen readers.
// The motion is on a box around each drawing, so the browser can draw it once and then just move it.

const around = (count: number) => Array.from({ length: count }, (_, n) => (n * 360) / count);

/** A line-drawn rangoli. It takes its colour from the text colour around it. */
export function Rangoli({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`rangoli ${className}`}>
    <svg viewBox="-300 -300 600 600" className="w-full" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle r="58" /><circle r="118" strokeDasharray="2 11" strokeLinecap="round" strokeWidth="6" /><circle r="196" /><circle r="290" strokeDasharray="2 15" strokeLinecap="round" strokeWidth="8" />
      {around(12).map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0-60C24-78 24-98 0-112-24-98-24-78 0-60Z" /><path d="M0-126C40-146 38-178 0-196-38-178-40-146 0-126Z" /><path d="M0-142C18-154 17-170 0-180-17-170-18-154 0-142Z" fill="currentColor" stroke="none" opacity=".55" />
        </g>
      ))}
      {around(24).map((turn) => (
        <g key={turn} transform={`rotate(${turn + 7.5})`}><path d="M-25-197C-24-236-12-254 0-270 12-254 24-236 25-197" /><circle cy="-226" r="6" fill="currentColor" stroke="none" /></g>
      ))}
    </svg>
    </div>
  );
}

const SPICES = {
  chilli: <><path d="M10 14C22 12 46 24 54 52 34 48 12 34 10 14Z" fill="#D93A2B" /><path d="M17 20C28 24 38 32 44 41" stroke="#F58A74" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M13 17C9 13 9 8 5 6" stroke="#2E7D32" strokeWidth="5" fill="none" strokeLinecap="round" /></>,
  lemon: <><circle cx="30" cy="30" r="24" fill="#F2C62B" /><circle cx="30" cy="30" r="20" fill="#FFF6CF" /><circle cx="30" cy="30" r="17" fill="#F8DB5A" /><path d="M30 13V47M15 21L45 39M45 21L15 39" stroke="#FFF6CF" strokeWidth="3" /></>,
  curry: <><path d="M8 52C22 42 38 26 52 6" stroke="#3B7A2C" strokeWidth="3" fill="none" /><g fill="#3B8A3F"><path d="M20 42C10 38 8 28 10 22 20 24 24 32 20 42ZM32 30C22 26 21 15 24 9 33 13 36 21 32 30ZM22 44C32 48 42 44 46 38 36 32 26 34 22 44ZM35 30C44 33 53 28 56 22 47 17 38 20 35 30Z" /></g></>,
  anise: <>{around(8).map((turn) => <g key={turn} transform={`translate(30 30) rotate(${turn})`}><path d="M0-4C8-10 7-21 0-27-7-21-8-10 0-4Z" fill="#7A4326" /><ellipse cy="-15" rx="2.6" ry="5" fill="#D9A05A" /></g>)}<circle cx="30" cy="30" r="5" fill="#5C2E18" /></>,
  onion: <g fill="none" strokeWidth="4"><circle cx="30" cy="30" r="23" stroke="#A8437A" /><circle cx="30" cy="30" r="17" stroke="#E9B8D2" /><circle cx="30" cy="30" r="11" stroke="#C97AA6" /><circle cx="30" cy="30" r="5" stroke="#E9B8D2" /></g>,
  tomato: <><circle cx="30" cy="30" r="24" fill="#C9301F" /><circle cx="30" cy="30" r="20" fill="#EE6A50" />{around(5).map((turn) => <g key={turn} transform={`translate(30 30) rotate(${turn})`}><path d="M0-5C8-7 8-15 0-17-8-15-8-7 0-5Z" fill="#C9301F" /><circle cx="-2" cy="-11" r="1.6" fill="#F9E3A0" /><circle cx="3" cy="-12" r="1.6" fill="#F9E3A0" /></g>)}</>,
  peanut: <><path d="M14 44C4 34 10 22 21 23 27 23 25 15 32 11 44 5 57 18 50 29 46 35 38 33 37 39 36 50 23 53 14 44Z" fill="#D9A05A" /><path d="M17 38l5-5M24 43l5-6M36 20l5-5M41 27l5-5" stroke="#A9702F" strokeWidth="3" strokeLinecap="round" /></>,
};

type Scattered = { spice: keyof typeof SPICES; place: string; turn: number };

/** Spices lying about. They drift slowly, each in its own time. */
export function Spices({ items }: { items: Scattered[] }) {
  return items.map(({ spice, place, turn }, n) => (
    <div key={place} aria-hidden className={`spice absolute ${place}`} style={{ "--n": n, "--turn": `${turn}deg` } as React.CSSProperties}>
      <svg viewBox="0 0 60 60" className="w-full">{SPICES[spice]}</svg>
    </div>
  ));
}
