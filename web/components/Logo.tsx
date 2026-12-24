const LETTERS = [..."twıggy"]; // an i without its dot, because a leaf grows there instead

/** The Twiggy wordmark. The letters stretch and settle. Size it with a text-size class. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="Twiggy Genie" className={`logo inline-block text-center leading-none whitespace-nowrap ${className}`}>
      <span aria-hidden>
        {LETTERS.map((letter, n) => (
          <span key={n} className="logo-letter relative" style={{ "--n": n } as React.CSSProperties}>
            {letter}
            {letter === "ı" && (
              <span className="logo-leaf absolute bottom-[0.72em] left-[28%] w-[0.44em]"><svg viewBox="0 0 40 40" className="w-full">
                <path d="M4 38C2 16 14 4 38 2 38 26 26 38 4 38Z" fill="#2E7D32" /><path d="M5 37C12 26 20 17 29 11" stroke="#B9D48B" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg></span>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}
