const LETTERS = [..."Twiggy"];

/** The Twiggy wordmark, with Genie as a tag beside it. Size it with a text-size class. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="Twiggy Genie" className={`logo relative inline-block font-display leading-none whitespace-nowrap ${className}`}>
      <span aria-hidden>
        {LETTERS.map((letter, n) => (
          <span key={n} className="logo-letter" style={{ "--n": n } as React.CSSProperties}>{letter}</span>
        ))}
        <span className="ml-[0.35em] inline-block translate-y-[0.1em] -rotate-6 rounded-[0.35em] border-2 border-ink bg-turmeric px-[0.45em] pt-[0.12em] pb-[0.2em] text-[0.5em] text-ink">genie</span>
      </span>
    </span>
  );
}
