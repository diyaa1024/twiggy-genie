import { DosaPicture, KhichdiPicture } from "./Illustrations";

type Props = { cuisine: string; className?: string };

/** One drawing per cuisine in the dataset. Decorative, so hidden from screen readers. */
export function CuisinePicture({ cuisine, className }: Props) {
  if (cuisine === "South Indian") return <DosaPicture className={className} />;
  const drawing = DRAWINGS[cuisine];
  if (!drawing) return <KhichdiPicture className={className} />;
  return <svg className={className} viewBox="0 0 200 150" aria-hidden>{drawing}</svg>;
}

const LEAF = "M0 0C5-9 15-9 21 0 15 9 5 9 0 0Z";
const shadow = <ellipse cx="104" cy="84" rx="66" ry="62" fill="#2a1e17" opacity=".16" />;

const DRAWINGS: Record<string, React.ReactNode> = {
  "North Indian": (
    <>
      {shadow}
      <circle cx="100" cy="75" r="64" fill="#B26A14" /><circle cx="100" cy="75" r="56" fill="#D9921F" /><circle cx="100" cy="75" r="50" fill="#C8451F" />
      <g fill="#FFF3DC"><rect x="70" y="52" width="24" height="20" rx="4" transform="rotate(-14 82 62)" /><rect x="106" y="58" width="24" height="20" rx="4" transform="rotate(18 118 68)" /><rect x="82" y="86" width="24" height="20" rx="4" transform="rotate(8 94 96)" /></g>
      <path d="M62 84C78 74 92 88 112 84S134 90 138 82" stroke="#F8D9A8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path transform="translate(98 48) rotate(-20)" d={LEAF} fill="#2E7D32" /><path transform="translate(116 98) rotate(24)" d={LEAF} fill="#2E7D32" />
    </>
  ),
  Biryani: (
    <>
      <ellipse cx="100" cy="132" rx="70" ry="9" fill="#2a1e17" opacity=".16" />
      <path d="M44 70C52 26 148 26 156 70Z" fill="#F0B93A" />
      <g stroke="#FFF3C4" strokeWidth="5" strokeLinecap="round"><path d="M66 58l9-7M86 48l11-2M112 44l10 4M130 56l8 6M98 60l11-3M76 66l9-2M118 64l10 2" /></g>
      <path d="M88 40l10-5M124 54l9 3M70 50l5-6" stroke="#D5641C" strokeWidth="5" strokeLinecap="round" />
      <path transform="translate(96 38) rotate(-50)" d={LEAF} fill="#2E7D32" /><path transform="translate(102 40) rotate(-10)" d={LEAF} fill="#4F8A35" />
      <path d="M34 72H166C170 112 142 132 100 132S30 112 34 72Z" fill="#8A4B1C" />
      <rect x="26" y="64" width="148" height="14" rx="7" fill="#B26A14" />
      <path d="M52 92C56 108 66 116 80 121" stroke="#C98A4B" strokeWidth="6" fill="none" strokeLinecap="round" />
    </>
  ),
  Chinese: (
    <>
      <ellipse cx="100" cy="136" rx="58" ry="7" fill="#2a1e17" opacity=".16" />
      <path d="M50 66C54 34 146 34 150 66Z" fill="#E9B04A" />
      <g fill="none" stroke="#F8DC94" strokeWidth="5" strokeLinecap="round"><path d="M62 62C70 40 88 40 92 62M84 62C92 36 112 38 116 62M108 62C116 42 134 44 138 62" /></g>
      <path d="M74 50l12 5M120 48l-8 8" stroke="#2E7D32" strokeWidth="6" strokeLinecap="round" /><path d="M98 44l8 6" stroke="#B3261E" strokeWidth="6" strokeLinecap="round" />
      <path d="M36 66H164C162 104 140 128 118 130H82C60 128 38 104 36 66Z" fill="#B3261E" />
      <path d="M41 82H159" stroke="#E8871E" strokeWidth="6" /><path d="M82 130h36v7H82Z" fill="#8C1B15" />
      <path d="M118 58L178 8M130 62L190 18" stroke="#6B3A16" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  Healthy: (
    <>
      {shadow}
      <circle cx="100" cy="75" r="64" fill="#EFE8DC" /><circle cx="100" cy="75" r="54" fill="#5E9A3F" />
      <g fill="#8CBF5E"><path transform="translate(58 62) rotate(-30) scale(2)" d={LEAF} /><path transform="translate(104 48) rotate(20) scale(2)" d={LEAF} /><path transform="translate(70 102) rotate(10) scale(2)" d={LEAF} /></g>
      <g fill="#D93A2B"><circle cx="82" cy="50" r="11" /><circle cx="128" cy="92" r="11" /></g>
      <g fill="#FBE9E0"><circle cx="82" cy="50" r="4" /><circle cx="128" cy="92" r="4" /></g>
      <g fill="#FFF8EA"><rect x="92" y="70" width="17" height="17" rx="3" transform="rotate(16 100 78)" /><rect x="62" y="80" width="15" height="15" rx="3" transform="rotate(-20 70 88)" /></g>
      <path d="M118 58a13 13 0 0 1 20 14Z" fill="#F0B93A" />
    </>
  ),
  Seafood: (
    <>
      {shadow}
      <ellipse cx="100" cy="76" rx="84" ry="56" fill="#EFE8DC" /><ellipse cx="100" cy="76" rx="72" ry="45" fill="#DCE5DE" />
      <path d="M42 80C62 44 110 44 134 76L160 56C157 70 157 86 162 100L134 84C110 112 62 112 42 80Z" fill="#E08A3C" />
      <path d="M74 60C68 72 68 88 74 98M92 60v40M110 64v32" stroke="#A95C1B" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="76" r="4.5" fill="#2a1e17" />
      <path d="M132 110a16 16 0 0 1 26-14Z" fill="#F2D64B" stroke="#C9A81E" strokeWidth="3" />
      <path transform="translate(80 106) rotate(8)" d={LEAF} fill="#2E7D32" />
    </>
  ),
  "Street Food": (
    <>
      <ellipse cx="100" cy="128" rx="76" ry="9" fill="#2a1e17" opacity=".16" />
      <path d="M18 104H182L166 128H34Z" fill="#D8C39A" />
      <path d="M44 72C44 28 152 28 152 72Z" fill="#D98A2B" /><path d="M62 52C74 40 98 36 116 40" stroke="#F5C871" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M38 76q10 14 20 0 10 14 20 0 10 14 20 0 10 14 20 0 10 14 20 0 10 14 20 0V70H38Z" fill="#4F8A35" />
      <rect x="46" y="78" width="104" height="15" rx="7" fill="#E9A32B" /><path d="M42 92H154C154 106 146 110 134 110H62C50 110 42 106 42 92Z" fill="#C97A22" />
      <path d="M160 100C168 84 184 84 188 74C176 72 160 82 154 98Z" fill="#2E7D32" />
    </>
  ),
  Desserts: (
    <>
      <ellipse cx="100" cy="134" rx="62" ry="8" fill="#2a1e17" opacity=".16" />
      <ellipse cx="100" cy="74" rx="68" ry="20" fill="#E3C27A" />
      <g fill="#7A3413"><circle cx="70" cy="60" r="23" /><circle cx="128" cy="60" r="23" /><circle cx="99" cy="46" r="24" /></g>
      <g stroke="#C77A4A" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M58 52q5-8 13-8M88 36q5-8 13-7M118 50q5-7 12-7" /></g>
      <g fill="#8CBF5E"><rect x="94" y="22" width="9" height="5" rx="2" /><rect x="104" y="30" width="9" height="5" rx="2" /><rect x="126" y="38" width="9" height="5" rx="2" /></g>
      <path d="M32 74C36 112 62 130 100 130S164 112 168 74C150 92 50 92 32 74Z" fill="#EFE8DC" />
      <path d="M50 100C64 110 136 110 150 100" stroke="#E8871E" strokeWidth="5" fill="none" />
    </>
  ),
};
