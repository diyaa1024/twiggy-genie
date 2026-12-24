import { CuisinePicture } from "./CuisinePicture";
import { KhichdiPicture, Thali } from "./Illustrations";

const LEAF = "M0 0C5-9 15-9 21 0 15 9 5 9 0 0Z";
const plate = (
  <>
    <ellipse cx="104" cy="88" rx="84" ry="54" fill="#2a1e17" opacity=".14" />
    <ellipse cx="100" cy="80" rx="84" ry="54" fill="#EFE8DC" /><ellipse cx="100" cy="78" rx="70" ry="43" fill="#FFFDF8" />
  </>
);
const bowl = (inside: string) => (
  <>
    <circle cx="105" cy="84" r="64" fill="#2a1e17" opacity=".14" />
    <circle cx="100" cy="76" r="64" fill="#EFE8DC" /><circle cx="100" cy="76" r="55" fill="#CFC4B3" /><circle cx="100" cy="76" r="51" fill={inside} />
  </>
);
const prawn = (place: string) => (
  <g transform={place}>
    <path d="M-20 12C-26-10-4-26 16-16 26-10 24 4 14 6 6 8 4 0 8-3-2-7-10 2-6 14Z" fill="#F0805A" />
    <path d="M-15-6l9 5M-5-16l4 9M8-18l-1 9" stroke="#C94F2E" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M-20 12l-9 6 13 4 9-8Z" fill="#C94F2E" />
  </g>
);

const DRAWINGS: Record<string, React.ReactNode> = {
  idli: (
    <>
      {plate}
      <path d="M26 80C50 48 140 38 176 70 160 108 70 118 26 80Z" fill="#3B8A3F" /><path d="M26 80C70 78 130 74 176 70" stroke="#6DA653" strokeWidth="3" fill="none" />
      <g><ellipse cx="66" cy="84" rx="27" ry="19" fill="#DDD3C2" /><ellipse cx="66" cy="79" rx="27" ry="18" fill="#FFFDF8" /><ellipse cx="104" cy="92" rx="27" ry="19" fill="#DDD3C2" /><ellipse cx="104" cy="87" rx="27" ry="18" fill="#FFFDF8" /><ellipse cx="90" cy="66" rx="26" ry="17" fill="#DDD3C2" /><ellipse cx="90" cy="61" rx="26" ry="17" fill="#FFFDF8" /></g>
      <circle cx="146" cy="74" r="24" fill="#B9AD9C" /><circle cx="146" cy="74" r="20" fill="#D9731F" /><path d="M136 70q8-7 18-1" stroke="#F6C06A" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="150" cy="80" r="3.5" fill="#2E7D32" /><circle cx="140" cy="80" r="3" fill="#B3261E" />
    </>
  ),
  vada: (
    <>
      {plate}
      {[[68, 82], [116, 92], [94, 58]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><ellipse cy="5" rx="29" ry="22" fill="#8A4B1C" /><ellipse rx="29" ry="22" fill="#D08A35" /><path d="M-20-6C-12-17 6-19 18-10" stroke="#F0BE72" strokeWidth="5" fill="none" strokeLinecap="round" /><ellipse cy="1" rx="8" ry="6" fill="#7A3F16" /></g>
      ))}
      <circle cx="152" cy="64" r="20" fill="#CFC4B3" /><circle cx="152" cy="64" r="16" fill="#8CBF5E" /><path d="M144 61q7-5 14 0" stroke="#DDF0C4" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </>
  ),
  panipuri: (
    <>
      {plate}
      {[[58, 78], [92, 60], [98, 98], [130, 78]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}><circle cy="3" r="21" fill="#A9651F" /><circle r="21" fill="#E3A544" /><path d="M-14-6Q-8-16 3-16" stroke="#F8DA96" strokeWidth="4.5" fill="none" strokeLinecap="round" /><ellipse cy="2" rx="11" ry="9" fill="#6A8F2E" /><circle cx="-3" cy="1" r="3.2" fill="#F7E3B0" /><circle cx="4" cy="4" r="3.2" fill="#F7E3B0" /><circle cx="3" cy="-3" r="2.4" fill="#B3261E" /></g>
      ))}
      <path d="M150 28H190L184 72H156Z" fill="#B9D48B" opacity=".95" /><path d="M153 42H187L184 72H156Z" fill="#5E8F2A" /><path transform="translate(160 38) rotate(-18)" d={LEAF} fill="#2E7D32" />
    </>
  ),
  kathi: (
    <>
      <ellipse cx="104" cy="126" rx="78" ry="10" fill="#2a1e17" opacity=".14" />
      <g transform="rotate(-24 100 80)">
        <rect x="26" y="52" width="148" height="52" rx="24" fill="#E7B565" /><path d="M60 58h20M96 62h26M130 57h16M112 92h20" stroke="#B87430" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="166" cy="78" rx="15" ry="26" fill="#C98A3A" /><ellipse cx="166" cy="78" rx="10" ry="20" fill="#7A3413" />
        <circle cx="164" cy="68" r="5" fill="#B3261E" /><circle cx="169" cy="80" r="5" fill="#8CBF5E" /><circle cx="163" cy="89" r="5" fill="#F3E4CC" />
        <path d="M22 50H98L88 64 98 78 88 92 98 106H22C10 90 10 66 22 50Z" fill="#FFFDF8" /><path d="M30 64H76M28 78H72M30 92H76" stroke="#E8871E" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  ),
  prawn: (<>{bowl("#E07A2C")}<path d="M58 92C74 108 122 112 142 90" stroke="#F6B26B" strokeWidth="6" fill="none" strokeLinecap="round" />{prawn("translate(80 64)")}{prawn("translate(122 72) rotate(70)")}{prawn("translate(88 104) rotate(-40) scale(.9)")}<path transform="translate(104 48) rotate(-20)" d={LEAF} fill="#2E7D32" /></>),
  paratha: (
    <>
      {plate}
      <g fill="#C98A3A"><ellipse cx="94" cy="86" rx="56" ry="31" /></g><ellipse cx="94" cy="80" rx="56" ry="31" fill="#E9BF77" /><ellipse cx="96" cy="74" rx="56" ry="31" fill="#C98A3A" /><ellipse cx="96" cy="68" rx="56" ry="31" fill="#F0CB87" />
      <g fill="#B87430"><ellipse cx="70" cy="62" rx="9" ry="5" /><ellipse cx="118" cy="58" rx="8" ry="4" /><ellipse cx="124" cy="78" rx="10" ry="5" /><ellipse cx="80" cy="82" rx="8" ry="4" /></g>
      <path d="M84 62l18-7 13 8-18 8Z" fill="#FFF3B8" /><path d="M84 62l13 9v9l-13-8Z" fill="#F0D66A" /><path d="M97 71l18-8v8l-18 9Z" fill="#F9E48E" />
      <circle cx="160" cy="92" r="17" fill="#CFC4B3" /><circle cx="160" cy="92" r="13" fill="#B3261E" /><circle cx="156" cy="89" r="3.5" fill="#F0B93A" /><circle cx="164" cy="95" r="3" fill="#F0B93A" />
    </>
  ),
  tikka: (
    <>
      {plate}
      {[62, 96].map((y, row) => (
        <g key={y} transform={`rotate(-9 100 ${y})`}>
          <path d={`M18 ${y}H184`} stroke="#8A6A48" strokeWidth="5" strokeLinecap="round" />
          <rect x={44 + row * 8} y={y - 14} width="28" height="28" rx="6" fill="#F2A33A" /><path d={`M${49 + row * 8} ${y - 6}h16`} stroke="#A9511B" strokeWidth="5" strokeLinecap="round" />
          <rect x={76 + row * 8} y={y - 12} width="11" height="24" rx="5" fill="#4F9A3C" /><rect x={91 + row * 8} y={y - 14} width="28" height="28" rx="6" fill="#F2A33A" /><path d={`M${97 + row * 8} ${y + 5}h15`} stroke="#A9511B" strokeWidth="5" strokeLinecap="round" />
          <rect x={123 + row * 8} y={y - 12} width="11" height="24" rx="5" fill="#C9447E" /><rect x={138 + row * 8} y={y - 13} width="24" height="26" rx="6" fill="#D93A2B" />
        </g>
      ))}
    </>
  ),
  brownie: (
    <>
      {plate}
      <path d="M46 84l46-17 40 14-46 19Z" fill="#7A4326" /><path d="M46 84l40 16v22l-40-17Z" fill="#4A2413" /><path d="M86 100l46-19v21l-46 20Z" fill="#5C2E18" />
      <path d="M72 52l46-17 38 14-44 18Z" fill="#8A4E2E" /><path d="M72 52l40 15v21L72 72Z" fill="#4A2413" /><path d="M112 67l44-18v20l-44 19Z" fill="#5C2E18" />
      <path d="M84 50C94 40 128 38 142 48 136 58 128 52 124 62 118 70 114 56 106 60 98 64 94 54 84 50Z" fill="#2F160B" /><g fill="#E9C48A"><circle cx="102" cy="48" r="4" /><circle cx="122" cy="47" r="4" /><circle cx="70" cy="84" r="4" /></g>
    </>
  ),
  rasmalai: (<>{bowl("#FBEBC2")}{[[78, 62], [122, 70], [92, 102]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><circle cy="4" r="20" fill="#E3BE62" /><circle r="20" fill="#F7DE8E" /><path d="M-9-4l7 5M5-7l5 8" stroke="#E07A2C" strokeWidth="3" strokeLinecap="round" /><rect x="-4" y="5" width="9" height="5" rx="2" fill="#6DA653" /></g>)}<path d="M60 86l7 5M112 44l8-3M126 100l7-5" stroke="#E07A2C" strokeWidth="3" strokeLinecap="round" /></>),
  bhel: (
    <>
      <ellipse cx="102" cy="138" rx="42" ry="7" fill="#2a1e17" opacity=".14" />
      <path d="M46 56C54 22 148 18 156 56Z" fill="#F0CB87" />
      <g fill="#FFF3D6"><circle cx="66" cy="46" r="8" /><circle cx="86" cy="34" r="8" /><circle cx="108" cy="32" r="8" /><circle cx="130" cy="40" r="8" /><circle cx="100" cy="48" r="8" /></g>
      <g fill="#D93A2B"><circle cx="76" cy="40" r="5" /><circle cx="120" cy="46" r="5" /></g><g fill="#6A9E3A"><circle cx="96" cy="30" r="4.5" /><circle cx="142" cy="49" r="4.5" /><circle cx="58" cy="52" r="4.5" /></g>
      <path d="M42 54H160L108 138H96Z" fill="#FFFDF8" /><path d="M60 54H82L100 138H97ZM104 54H126L105 138H102Z" fill="#B3261E" opacity=".85" />
      <path d="M150 20L128 52" stroke="#B87430" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  rice: (
    <>
      {plate}
      <path d="M48 88C44 52 82 34 108 40 142 44 156 68 150 90 128 108 72 108 48 88Z" fill="#F6E3AE" />
      <g stroke="#FFFDF8" strokeWidth="4.5" strokeLinecap="round"><path d="M68 70l8-5M88 54l9 2M112 56l7-4M126 74l8 4M92 78l9-3M72 90l8 2M112 92l9-2" /></g>
      <g fill="#5E9A3F"><circle cx="82" cy="66" r="4.5" /><circle cx="118" cy="68" r="4.5" /><circle cx="100" cy="92" r="4.5" /><circle cx="136" cy="88" r="4.5" /></g><path d="M100 64l9 5M66 80l8 4M126 60l6-6" stroke="#D9731F" strokeWidth="5.5" strokeLinecap="round" />
      <path transform="translate(96 44) rotate(-16)" d={LEAF} fill="#2E7D32" />
    </>
  ),
  chicken: (
    <>
      {bowl("#C4481E")}
      <path d="M60 58C76 46 92 62 110 54S136 60 142 58" stroke="#F8D9A8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <g transform="rotate(28 100 80)"><path d="M130 74h32a7 7 0 1 1 5 10 7 7 0 1 1-9 5H130Z" fill="#FFF3DC" /><path d="M56 82C56 58 84 50 106 58 122 64 136 72 136 81S122 98 106 104C84 112 56 106 56 82Z" fill="#9A4A1A" /><path d="M70 74C78 64 94 62 106 68" stroke="#DE9450" strokeWidth="6" fill="none" strokeLinecap="round" /></g>
      <path transform="translate(70 102) rotate(12)" d={LEAF} fill="#2E7D32" /><path transform="translate(118 44) rotate(-20) scale(.8)" d={LEAF} fill="#4F9A3C" />
    </>
  ),
  custard: (
    <>
      <ellipse cx="102" cy="140" rx="36" ry="6" fill="#2a1e17" opacity=".14" /><path d="M56 40H146L132 128C130 134 74 134 72 128Z" fill="#FFFDF8" /><path d="M59 54H143L131 122C128 128 76 128 73 122Z" fill="#F7D25A" />
      <path d="M62 76H140L137 92H65Z" fill="#FBE59A" /><ellipse cx="101" cy="54" rx="42" ry="9" fill="#FBE59A" />
      <circle cx="80" cy="46" r="11" fill="#D93A2B" /><circle cx="104" cy="40" r="12" fill="#F2913A" /><circle cx="126" cy="47" r="10" fill="#6B2A5B" /><circle cx="94" cy="54" r="7" fill="#8CBF5E" /><path transform="translate(100 28) rotate(-24)" d={LEAF} fill="#2E7D32" />
    </>
  ),
  chikki: (
    <>
      {plate}
      {[[62, 62, -8], [102, 78, 10]].map(([x, y, turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn} 24 16)`}><rect y="5" width="58" height="38" rx="6" fill="#8A4B1C" /><rect width="58" height="38" rx="6" fill="#C97A22" />{[[12, 11], [30, 9], [46, 13], [20, 26], [39, 27]].map(([px, py]) => <ellipse key={px} cx={px} cy={py} rx="7" ry="5" fill="#F3D9A4" />)}</g>
      ))}
    </>
  ),
};

// The first word found in the dish's name decides the picture, so the order matters.
const BY_NAME: [string, string][] = [
  ["idli", "idli"], ["medu vada", "vada"], ["pani puri", "panipuri"], ["bhel", "bhel"], ["sprouts", "bhel"], ["kathi", "kathi"],
  ["prawn", "prawn"], ["crab", "prawn"], ["paratha", "paratha"], ["bhature", "paratha"], ["tikka", "tikka"], ["brownie", "brownie"],
  ["rasmalai", "rasmalai"], ["custard", "custard"], ["chikki", "chikki"], ["fried rice", "rice"], ["lemon rice", "rice"], ["jeera", "rice"], ["upma", "rice"],
  ["butter chicken", "chicken"], ["chettinad", "chicken"], ["rogan", "chicken"], ["grilled chicken", "chicken"], ["kung pao", "chicken"],
];

// Dishes that look like one of the cuisine drawings. Their name is a better guide than the restaurant:
// "Biryani Express 31" sells desserts.
const LOOKS_LIKE: [string, string][] = [
  ["dosa", "South Indian"], ["biryani", "Biryani"], ["noodles", "Chinese"], ["manchurian", "Chinese"], ["chilli paneer", "Chinese"],
  ["paneer", "North Indian"], ["dal", "North Indian"], ["pav", "Street Food"], ["dabeli", "Street Food"], ["fish", "Seafood"], ["salad", "Healthy"], ["gulab", "Desserts"],
];

/** A picture for a dish, by its name. A name we don't know gets its cuisine's picture. */
export function DishPicture({ name, cuisine = "", className }: { name: string; cuisine?: string; className?: string }) {
  const lower = name.toLowerCase();
  if (lower.includes("thali")) return <Thali className={className} />;
  if (lower.includes("khichdi")) return <KhichdiPicture className={className} />;
  const found = BY_NAME.find(([word]) => lower.includes(word));
  const similar = LOOKS_LIKE.find(([word]) => lower.includes(word));
  if (!found) return <CuisinePicture cuisine={similar ? similar[1] : cuisine} className={className} />;
  return <svg className={className} viewBox="0 0 200 150" aria-hidden>{DRAWINGS[found[1]]}</svg>;
}
