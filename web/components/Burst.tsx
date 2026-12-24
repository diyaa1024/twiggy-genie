// A comic-book burst: points on two circles, joined in turn.
const SPIKES = 15;
const POINTS = Array.from({ length: SPIKES * 2 }, (_, i) => {
  const angle = (i * Math.PI) / SPIKES;
  const far = i % 2 === 0 ? 1 : 0.8;
  return `${(100 + 94 * far * Math.cos(angle)).toFixed(1)},${(76 + 70 * far * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

export function Burst({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`relative grid place-items-center ${className}`}>
      <svg viewBox="0 0 208 162" aria-hidden className="w-full">
        <polygon points={POINTS} transform="translate(8 9)" fill="#2a1e17" stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round" />
        <polygon points={POINTS} fill="#fffdf8" stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <span className="absolute inset-0 grid -translate-x-[2%] -translate-y-[3%] -rotate-6 place-items-center text-center font-display leading-[1.02] text-chilli">
        <span>{children}</span>
      </span>
    </span>
  );
}

export function Spark({ n, className = "" }: { n: number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={`spark absolute ${className}`} style={{ "--n": n } as React.CSSProperties}>
      <path d="M20 3Q22 18 37 20 22 22 20 37 18 22 3 20 18 18 20 3Z" fill="#fffdf8" stroke="#2a1e17" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
