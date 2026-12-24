/** Genie, coming out of the lamp. Changing `rubs` plays the entrance again.
    Two drawings, one on the other, so that Genie can move while the lamp stays still. */
export function GeniePicture({ rubs, className }: { rubs: number; className?: string }) {
  return (
    <div aria-hidden className={`relative ${className}`}>
      <div key={rubs} className={rubs > 0 ? "genie-out" : undefined}>
        <div className="genie-body"><svg viewBox="0 0 220 250" className="w-full overflow-visible" strokeLinecap="round" strokeLinejoin="round">
          <path d="M184 182C216 160 182 140 158 146 132 152 120 140 126 116L70 110C60 156 96 176 138 171 160 168 162 178 170 190Z" fill="#6B2A5B" />
          <path d="M92 152C112 166 140 160 162 158" stroke="#8B3F78" strokeWidth="7" fill="none" />
          <path d="M142 88C164 86 174 70 174 48" fill="none" stroke="#A3558F" strokeWidth="18" /><circle cx="174" cy="46" r="11" fill="#A3558F" /><path d="M166 62h17" stroke="#F9BE3C" strokeWidth="6" />
          <path d="M50 94C50 74 72 66 98 66S146 74 146 94C146 122 126 136 98 136S50 120 50 94Z" fill="#8B3F78" />
          <path d="M66 70C76 94 88 104 98 108 108 104 120 94 130 70 118 64 78 64 66 70Z" fill="#A3558F" /><path d="M66 70C76 94 88 104 98 108 108 104 120 94 130 70" stroke="#F9BE3C" strokeWidth="5" fill="none" /><circle cx="98" cy="110" r="6" fill="#B3261E" />
          <path d="M60 122C80 134 116 134 136 122L132 134C114 144 82 144 66 134Z" fill="#F9BE3C" />
          <path d="M56 90C36 100 42 122 70 116" fill="none" stroke="#A3558F" strokeWidth="16" />
          <circle cx="98" cy="48" r="32" fill="#A3558F" /><circle cx="67" cy="54" r="6" fill="#A3558F" /><circle cx="67" cy="63" r="3.5" fill="#F9BE3C" /><circle cx="129" cy="54" r="6" fill="#A3558F" /><circle cx="129" cy="63" r="3.5" fill="#F9BE3C" />
          <path d="M62 42C54 4 142 4 134 42 116 30 80 30 62 42Z" fill="#F9BE3C" /><path d="M76 34C80 20 96 12 114 14M100 30C108 21 118 20 126 25" fill="none" stroke="#E09A1E" strokeWidth="4" />
          <path d="M98 14C86 4 94-8 104-2 112 4 106 14 98 14Z" fill="#2E7D32" /><circle cx="98" cy="25" r="6.5" fill="#B3261E" />
          <path d="M84 62Q98 78 112 62Z" fill="#fffdf8" /><path d="M85 48v2M111 48v2" stroke="#2a1e17" strokeWidth="8" /><circle cx="78" cy="60" r="5" fill="#C97AA6" /><circle cx="118" cy="60" r="5" fill="#C97AA6" />
        </svg></div>
      </div>
      <svg viewBox="0 0 220 250" className="absolute inset-0 w-full">
        <ellipse cx="108" cy="241" rx="70" ry="7" fill="#2a1e17" opacity=".16" />
      <path d="M48 196C14 184 12 232 60 224" fill="none" stroke="#B26A14" strokeWidth="9" strokeLinecap="round" />
      <path d="M42 194C60 184 124 182 142 194 158 194 164 184 186 178 182 206 154 230 118 234H86C60 230 42 214 42 194Z" fill="#D9921F" />
      <path d="M58 201C76 194 104 194 124 198" fill="none" stroke="#F9D68A" strokeWidth="6" strokeLinecap="round" /><path d="M84 233h36l9 11H75Z" fill="#B26A14" /><circle cx="98" cy="215" r="7" fill="#B3261E" />
      </svg>
    </div>
  );
}
