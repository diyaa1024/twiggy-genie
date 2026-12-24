/** Genie, coming out of the lamp. Changing `rubs` plays the entrance again. */
export function GeniePicture({ rubs, className }: { rubs: number; className?: string }) {
  return (
    <svg viewBox="0 -8 220 258" aria-hidden className={className}>
      <ellipse cx="104" cy="240" rx="66" ry="7" fill="#2a1e17" opacity=".2" />
      <g key={rubs} className={rubs > 0 ? "genie-out" : undefined}>
        <g className="genie-body" stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          {/* Smoke tail, then the body it grows into */}
          <path d="M184 178C214 158 178 142 158 146 130 152 116 140 124 118L72 112C62 156 96 174 138 170 160 168 162 176 172 186Z" fill="#6B2A5B" />
          <path d="M52 92C52 74 72 66 98 66S146 74 146 94C146 122 126 138 100 138S52 120 52 92Z" fill="#6B2A5B" />
          {/* Arms: one waving, one on the belly */}
          <path d="M142 86C162 84 172 70 172 50" fill="none" strokeWidth="25" /><path d="M142 86C162 84 172 70 172 50" fill="none" stroke="#8B3F78" strokeWidth="15" />
          <path d="M58 90C40 98 44 118 70 116" fill="none" strokeWidth="23" /><path d="M58 90C40 98 44 118 70 116" fill="none" stroke="#8B3F78" strokeWidth="13" />
          <path d="M72 76L98 104 128 76" fill="none" stroke="#F9BE3C" strokeWidth="8" />
          {/* Head */}
          <circle cx="100" cy="48" r="33" fill="#8B3F78" />
          <path d="M64 40C58 6 142 6 136 40 118 30 82 30 64 40Z" fill="#F9BE3C" />
          <path d="M80 33C84 20 100 12 116 13M104 30C110 22 120 19 128 23" fill="none" strokeWidth="3.5" />
          <path d="M100 8C90-2 98-10 106-4 112 2 106 8 100 8Z" transform="translate(0 6)" fill="#2E7D32" strokeWidth="4" />
          <circle cx="100" cy="27" r="6" fill="#B3261E" strokeWidth="4" />
          <path d="M86 62Q100 78 114 62Z" fill="#fffdf8" strokeWidth="4" />
          <path d="M87 48v3M113 48v3" strokeWidth="8" />
        </g>
      </g>
      <g stroke="#2a1e17" strokeWidth="5" strokeLinejoin="round">
        <path d="M48 194C16 184 14 230 58 224" fill="none" strokeWidth="15" /><path d="M48 194C16 184 14 230 58 224" fill="none" stroke="#D9921F" strokeWidth="6" />
        <path d="M44 194C62 184 124 182 142 194 158 194 164 184 184 178 180 206 152 230 116 234H86C62 230 44 214 44 194Z" fill="#E8871E" />
        <path d="M80 232h40l8 12H72Z" fill="#B26A14" />
        <path d="M62 200C78 194 104 194 122 198" fill="none" stroke="#F9D68A" strokeWidth="6" strokeLinecap="round" />
        <circle cx="96" cy="214" r="6" fill="#B3261E" strokeWidth="4" />
      </g>
    </svg>
  );
}
