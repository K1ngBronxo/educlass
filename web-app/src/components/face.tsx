import { memo, useId } from "react";
import { type Look, readLook } from "@/lib/avatar";

const SKIN = [
  ["#4a2c1d", "#38200f"], ["#5f3a25", "#4a2b19"], ["#7a4b2f", "#613820"], ["#93603c", "#784a2b"],
  ["#aa734a", "#8d5b36"], ["#c08a5c", "#a27046"], ["#d5a274", "#b9855a"], ["#ecc6a0", "#d3a57c"],
];
const TINT = [["#17130f", "#383027"], ["#2a211b", "#4a3d33"], ["#46291a", "#694330"], ["#6f3420", "#965038"], ["#a86f33", "#cb9152"], ["#8b8680", "#b3aea7"]];
const BACK = ["#efe3cd", "#cfe0ea", "#cfe3d6", "#efd5d2", "#ded6ea", "#e6c3a8", "#c3c8cc", "url(#sun)"];
const GOLD = "#f6b42c";
const INK = "#17130f";

const dots = (points: number[][], r: number, fill: string) => points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={fill} />);
/** A row of points round the top of the head, for curls and knots. */
const arc = (n: number, rx: number, ry: number, from = 200, to = 340) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return [60 + rx * Math.cos(a), 54 + ry * Math.sin(a)];
  });

const CAP = "M32.5 54C31 33 43 22 60 22s29 11 27.500 32c-1.500-8-4-13-8-15.500C73 35 47 35 40.500 38.500c-4 2.500-6.500 7.500-8 15.500Z";
const LINE = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

function HairBack({ look, c, hi }: { look: Look; c: string; hi: string }) {
  switch (look.hair) {
    case 2:
      return <><circle cx="60" cy="42" r="37" fill={c} />{dots(arc(15, 35, 34, 165, 375), 5.500, c)}</>;
    case 5:
      return (
        <g>
          <path d="M31 48c-6 18-7 38-5 56h16l2-50h32l2 50h16c2-18 1-38-5-56Z" fill={c} />
          <g {...LINE} stroke={hi} strokeWidth="1.300" opacity=".7" strokeDasharray="3 2.500">
            <path d="M31 58c-2 14-3 30-1 45M36 60c-1 14-1 30 0 43M89 58c2 14 3 30 1 45M84 60c1 14 1 30 0 43" />
          </g>
          {dots([[28, 103], [35, 104], [85, 104], [92, 103]], 2, GOLD)}
        </g>
      );
    case 6:
      return <><circle cx="60" cy="16" r="13.500" fill={c} /><g {...LINE} stroke={hi} strokeWidth="1.400" opacity=".7"><path d="M49 17c6-6 16-6 22 0M51 11c5-4 13-4 18 0M52 23c5-4 11-4 16 0" /></g></>;
    case 8:
      return (
        <g {...LINE} stroke={c} strokeWidth="6.500">
          <path d="M34 42c-6 12-8 26-6 44M40 40c-6 14-8 30-6 48M86 42c6 12 8 26 6 44M80 40c6 14 8 30 6 48" />
        </g>
      );
    case 9:
      return <>{[29, 91].map((x) => <g key={x}><circle cx={x} cy="29" r="15" fill={c} />{dots(Array.from({ length: 9 }, (_, i) => [x + 13 * Math.cos(i * 0.7), 29 + 13 * Math.sin(i * 0.7)]), 3.800, c)}</g>)}</>;
    case 13:
      return <path d="M60 17c-26 0-36 19-35 42 1 20-3 32-9 43 13 9 75 9 88 0-6-11-8-23-9-43 1-23-9-42-35-42Z" fill={["#2f3a4a", "#5a3a45", "#35524a", "#6b5a45", "#ece7df", "#8b8680"][look.tint]} />;
    default:
      return null;
  }
}

function HairFront({ look, c, hi }: { look: Look; c: string; hi: string }) {
  const cloth = ["#c2402f", "#2f5d62", "#5b3a6e", "#a5562a", "#2c4a7a", "#4d4a46"][look.tint];
  switch (look.hair) {
    case 0:
      return <path d="M33 50c-1-18 10-27 27-27s28 9 27 27c-2-8-5-11.500-10-13.500-9-3-25-3-34 0-5 2-8 5.500-10 13.500Z" fill={c} opacity=".92" />;
    case 1:
      return <><path d={CAP} fill={c} />{dots(arc(13, 27.500, 30, 188, 352), 5, c)}</>;
    case 2:
      return <path d={CAP} fill={c} />;
    case 3:
      return <><path d={CAP} fill={c} />{arc(9, 29, 32, 192, 348).map(([x, y], i) => <path key={i} d={`M${60 + (x - 60) * 0.75} ${54 + (y - 54) * 0.8}L${x} ${y - 3}`} {...LINE} stroke={i % 2 ? hi : c} strokeWidth="6" />)}</>;
    case 4:
      return <><path d={CAP} fill={c} /><g {...LINE} stroke={hi} strokeWidth="1.500"><path d="M39 40c1-7 4-12 9-15M47 36.500c0-6 2-10 5-13M56 35c0-5 1-9 2-12.500M64 35c0-5-1-9-2-12.500M73 36.500c0-6-2-10-5-13M81 40c-1-7-4-12-9-15" /></g></>;
    case 5:
    case 6:
      return <><path d={CAP} fill={c} /><g {...LINE} stroke={hi} strokeWidth="1.300" opacity=".75"><path d="M60 23v12M50 25l-4 12M70 25l4 12M42 30l-6 13M78 30l6 13" /></g></>;
    case 7:
      return <><path d={CAP} fill={c} />{[[38, 29], [49, 20], [60, 16.500], [71, 20], [82, 29]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="6.500" fill={c} /><path d={`M${x - 3} ${y + 1}a3 3 0 1 1 3 2.500`} {...LINE} stroke={hi} strokeWidth="1.300" /></g>)}</>;
    case 8:
      return <><path d={CAP} fill={c} /><g {...LINE} stroke={hi} strokeWidth="1.600" opacity=".8"><path d="M44 27c-4 4-7 10-8 17M53 23.500c-3 4-5 8-6 13M67 23.500c3 4 5 8 6 13M76 27c4 4 7 10 8 17" /></g></>;
    case 9:
      return <><path d={CAP} fill={c} /><path d="M60 22.500v13" {...LINE} stroke={hi} strokeWidth="1.300" /></>;
    case 10:
      return <path d="M33 50l1.500-31c0-6 4-9 10-9h31c6 0 10 3 10 9L87 50c-2-8-5-11.500-10-13.500-9-3-25-3-34 0-5 2-8 5.500-10 13.500Z" fill={c} />;
    case 12:
      return (
        <g>
          <path d="M31 47C28 24 42 13 60 13s32 11 29 34c-7-8-17-11-29-11s-22 3-29 11Z" fill={cloth} />
          <path d="M60 15c8-14 26-10 25 1-1 8-12 10-19 6 7 6 2 14-6 10-8 4-13-4-6-10-7 4-18 2-19-6-1-11 17-15 25-1Z" fill={cloth} stroke="#0002" strokeWidth="1" />
          <path d="M33 41c7-6 16-8.500 27-8.500S80 35 87 41" {...LINE} stroke={GOLD} strokeWidth="2.200" />
        </g>
      );
    case 13:
      return <path fillRule="evenodd" d="M60 18c-24 0-32 18-31 39 1 22 14 36 31 36s30-14 31-36c1-21-7-39-31-39Zm0 15c-16 0-23 9-23 24 0 17 10 28 23 28s23-11 23-28c0-15-7-24-23-24Z" fill={["#3b485b", "#6d4753", "#426359", "#806c54", "#f7f3ec", "#a09a93"][look.tint]} />;
    default:
      return null;
  }
}

const BODY = "M12 124c1-22 18-32 36-34l12 6 12-6c18 2 35 12 36 34Z";
function Outfit({ n, id }: { n: number; id: string }) {
  const collar = (fill: string, edge = "#0002") => <path d="M47 88l-5 5 11 13 7-9 7 9 11-13-5-5-13 9Z" fill={fill} stroke={edge} strokeWidth=".8" strokeLinejoin="round" />;
  switch (n) {
    case 1:
      return <><pattern id={`${id}c`} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#e9d9b8" /><path d="M0 0h4v4H0zM4 4h4v4H4z" fill="#8a5a3a" opacity=".55" /></pattern><path d={BODY} fill={`url(#${id}c)`} />{collar("#fff")}</>;
    case 2:
      return <><path d={BODY} fill="#23272f" /><path d="M46 90l14 26 14-26-14 7Z" fill="#fff" /><path d="M58 99h4l2 18h-8Z" fill="#9b2c22" /><path d="M46 89l-8 4 18 31h4ZM74 89l8 4-18 31h-4Z" fill="#363c47" /><path d="M82 104h9l-1 7-3.500 3-3.500-3Z" fill={GOLD} /></>;
    case 3:
      return <><path d={BODY} fill="#4e7a62" />{collar("#3c6350")}<path d="M60 97v16" stroke="#3c6350" strokeWidth="4" />{dots([[60, 103], [60, 109]], 1, "#fff")}</>;
    case 4:
      return <><path d={BODY} fill="#a33a2c" /><path d="M46 90c3 9 25 9 28 0" {...LINE} stroke="#fff" strokeWidth="3" /><path d="M24 104l72 0" stroke="#fff" strokeWidth="5" opacity=".9" /></>;
    case 5:
      return <><path d={BODY} fill="#f4f4f1" /><path d="M46 90l14 30 14-30-14 7Z" fill="#6f95a8" /><path d="M46 89l-8 5 9 7-3 4 14 19 2-4ZM74 89l8 5-9 7 3 4-14 19-2-4Z" fill="#fff" stroke="#cfcfc9" strokeWidth=".9" /><path d="M80 110h11v10H80z" fill="#fff" stroke="#cfcfc9" /><path d="M83 106v8M87 107v7" stroke="#9b2c22" strokeWidth="1.600" /></>;
    case 6:
      return <><path d={BODY} fill="#d9cfb8" /><path d="M46 91l14 6 14-6v5H46Z" fill="#c5b999" /><path d="M36 124v-14h48v14ZM36 111l5-20h6l-2 20ZM84 111l-5-20h-6l2 20Z" fill="#35506b" />{dots([[41, 111], [79, 111]], 2.400, GOLD)}<path d="M51 115h18v9H51z" fill="#2b4158" /></>;
    case 7:
      return <><path d={BODY} fill="#f7f3ea" /><path d="M51 92l4 32h10l4-32-9 5Z" fill="#c8871b" />{[98, 106, 114].map((y) => <g key={y}><path d={`M53 ${y}h14v3H53z`} fill="#1f5a3c" /><path d={`M54 ${y + 4}h12v2H54z`} fill="#a3281e" /></g>)}<path d="M46 90l5 2 9 7 9-7 5-2" {...LINE} stroke={GOLD} strokeWidth="2.500" /></>;
    case 8:
      return <><path d={BODY} fill="#1d1c20" /><path d="M46 90c-2 14 6 26 14 34 8-8 16-20 14-34l-14 8Z" fill={GOLD} /><path d="M49 91c0 11 5 20 11 26 6-6 11-15 11-26l-11 7Z" fill="#2c2a30" /></>;
    default:
      return <><path d={BODY} fill="#fdfdfb" /><path d="M58 99h4l3 25h-10Z" fill="#23272f" /><path d="M56.500 96h7l-1.500 5h-4Z" fill="#23272f" />{collar("#fff", "#c9c9c4")}</>;
  }
}

function Eyes({ n }: { n: number }) {
  const pair = (el: (x: number, side: number) => React.ReactNode) => [48.5, 71.5].map((x, i) => <g key={x}>{el(x, i ? 1 : -1)}</g>);
  if (n === 2) return <g {...LINE} stroke={INK} strokeWidth="2.400">{pair((x) => <path d={`M${x - 4.5} 57c2-4 7-4 9 0`} />)}</g>;
  if (n === 4) return <>{pair((x) => <><ellipse cx={x} cy="56.500" rx="5" ry="3.600" fill="#fff" /><circle cx={x} cy="56.800" r="2.900" fill={INK} /><path d={`M${x - 5.500} 54.500c3-2 8-2 11 0`} {...LINE} stroke={INK} strokeWidth="1.700" /></>)}</>;
  const r = n === 1 ? 5.4 : 4.6;
  return <>{pair((x, s) => <><ellipse cx={x} cy="56" rx={r} ry={r + 0.6} fill="#fff" /><circle cx={x} cy="56.600" r={r * 0.68} fill={INK} /><circle cx={x + 1.300} cy="55" r="1.100" fill="#fff" />{n === 3 && <path d={`M${x + s * 4} 52.500l${s * 3.200}-2.200M${x + s * 5} 54.800l${s * 3.400}-.9M${x - 4.800} 53c3-3.200 6.600-3.200 9.600 0`} {...LINE} stroke={INK} strokeWidth="1.500" />}</>)}</>;
}

function Mouth({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <><path d="M50 70.500h20c0 7-4.500 10.500-10 10.500s-10-3.500-10-10.500Z" fill="#5a1f1b" /><path d="M51 70.500h18c0 2-1 3-2 3H53c-1 0-2-1-2-3Z" fill="#fff" /><path d="M54.500 79c2-3 9-3 11 0-3 2.500-8 2.500-11 0Z" fill="#c0635a" /></>;
    case 2:
      return <><path d="M50 70c3 2 17 2 20 0 0 6-4 8.500-10 8.500S50 76 50 70Z" fill="#fff" stroke="#5a1f1b" strokeWidth="1.500" strokeLinejoin="round" /><path d="M56.700 71.400v6.600M63.300 71.400v6.600" stroke="#5a1f1b" strokeWidth=".5" opacity=".5" /></>;
    case 3:
      return <path d="M53.500 73.500c4 1.400 9 1.400 13 0" {...LINE} stroke="#5a1f1b" strokeWidth="2.400" />;
    case 4:
      return <path d="M53 73c5 3.500 11 2.500 14.500-2.500" {...LINE} stroke="#5a1f1b" strokeWidth="2.400" />;
    default:
      return <path d="M51.500 71.500c3.500 6 13.500 6 17 0" {...LINE} stroke="#5a1f1b" strokeWidth="2.500" />;
  }
}

function Frame({ n }: { n: number }) {
  const ring = (deg: number, el: React.ReactNode) => <g key={deg} transform={`rotate(${deg} 60 60)`}>{el}</g>;
  const every = (count: number, el: (i: number) => React.ReactNode) => Array.from({ length: count }, (_, i) => ring((360 / count) * i, el(i)));
  switch (n) {
    case 1:
      return <circle cx="60" cy="60" r="56.500" {...LINE} stroke={GOLD} strokeWidth="3.500" />;
    case 2:
      return <><circle cx="60" cy="60" r="56" {...LINE} stroke="#3f6b52" strokeWidth="2" />{every(22, (i) => <path d="M60 1.500c4 2 4 6 0 8.500-4-2.500-4-6.500 0-8.500Z" fill={i % 2 ? "#3f6b52" : "#6f9a7d"} transform="rotate(28 60 5)" />)}</>;
    case 3:
      return <>{every(36, (i) => <circle cx="60" cy="4.500" r="4" fill={["#a3281e", GOLD, "#1f5a3c"][i % 3]} />)}</>;
    case 4:
      return <><circle cx="60" cy="60" r="55.500" {...LINE} stroke="#17130f" strokeWidth="9" />{every(24, (i) => <path d="M56 1h8v8h-8z" fill={[GOLD, "#1f5a3c", GOLD, "#a3281e"][i % 4]} />)}</>;
    case 5:
      return <><circle cx="60" cy="60" r="56.500" {...LINE} stroke={GOLD} strokeWidth="3" />{every(8, () => <path d="M60-.5l1.900 3.800 4.200.6-3 3 .7 4.200-3.800-2-3.800 2 .7-4.200-3-3 4.200-.6Z" fill={GOLD} stroke="#17130f" strokeWidth=".8" />)}</>;
    case 6:
      return <><circle cx="60" cy="60" r="56" {...LINE} stroke={GOLD} strokeWidth="4.500" /><circle cx="60" cy="60" r="52.800" {...LINE} stroke="#17130f" strokeWidth="1" /><path d="M46 13.500L43.500 1l8 5L60-2.500 68.500 6l8-5L74 13.500c-9-2.500-19-2.500-28 0Z" fill={GOLD} stroke="#17130f" strokeWidth="1.200" strokeLinejoin="round" />{dots([[60, 8]], 1.800, "#a3281e")}</>;
    default:
      return null;
  }
}

/** One person's cartoon. `seed` gives people who have not made one yet a steady face of their own. */
export const Face = memo(function Face({ code, seed = "", look: given, className = "size-11", label }: { code?: string; seed?: string; look?: Look; className?: string; label?: string }) {
  const id = useId().replace(/[^\w-]/g, "");
  const look = given ?? readLook(code, seed);
  const [skin, shade] = SKIN[look.skin];
  const [c, hi] = TINT[look.tint];
  const covered = look.hair === 13;
  const back = BACK[look.back].replace("#sun", `#${id}s`);
  return (
    <svg viewBox="-4 -4 128 128" className={`shrink-0 ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <clipPath id={`${id}k`}><circle cx="60" cy="60" r="56" /></clipPath>
        <linearGradient id={`${id}s`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f3c98b" /><stop offset="1" stopColor="#e39a7b" /></linearGradient>
      </defs>
      <g clipPath={`url(#${id}k)`}>
        <rect width="120" height="120" fill={back} />
        <g transform="translate(0 4)">
          <HairBack look={look} c={c} hi={hi} />
          <path d="M50 74h20v18c-4 6-16 6-20 0Z" fill={shade} />
          <Outfit n={look.outfit} id={id} />
          {look.extra === 5 && dots(Array.from({ length: 11 }, (_, i) => [47 + i * 2.6, 91 + 6 * Math.sin((i / 10) * Math.PI)]), 1.7, GOLD)}
          {!covered && <><circle cx="33" cy="58" r="5.500" fill={skin} /><circle cx="87" cy="58" r="5.500" fill={skin} /><path d="M31.500 56.500c2 0 2.500 2 1.500 3.500M88.500 56.500c-2 0-2.500 2-1.500 3.500" {...LINE} stroke={shade} strokeWidth="1.300" /></>}
          <path d="M33 52c0-17 11-27 27-27s27 10 27 27c0 20-12 35-27 35S33 72 33 52Z" fill={skin} />
          {look.mark === 4 && <path d="M35 62c2 17 13 25.500 25 25.500S83 79 85 62c-3 6-6 8-10 8-4-2.500-26-2.500-30 0-4 0-7-2-10-8Z" fill={c} opacity=".9" />}
          <HairFront look={look} c={c} hi={hi} />
          <g {...LINE} stroke={look.tint > 3 ? "#5b4a3c" : c} strokeWidth={look.brows === 3 ? 3.4 : 2.2}>
            {look.brows === 1 ? <path d="M43.500 47.500h9.500M67 47.500h9.500" /> : look.brows === 2 ? <path d="M43 47c2-4 7-5 10.500-2.500M66.500 44.500C70 42 75 43 77 47" /> : <path d="M43 48.500c2.500-2.500 7-3 10-1.500M67 47c3-1.500 7.500-1 10 1.500" />}
          </g>
          <Eyes n={look.eyes} />
          <path d={["M56.500 65.500c1.500 2.200 5.500 2.200 7 0", "M54.500 64.500c.5 3 3 3 5.500 2.500 2.500.5 5 .5 5.500-2.500", "M58 65.500c1 1.400 3 1.400 4 0"][look.nose]} {...LINE} stroke={shade} strokeWidth="2.200" />
          {look.mark === 5 && <path d="M50 69.500c3-3 7-3 10-1 3-2 7-2 10 1-4 1.500-7 1-10 .3-3 .7-6 1.200-10-.3Z" fill={c} />}
          <Mouth n={look.mouth} />
          {look.mark === 1 && dots([[42, 64], [45, 66.5], [48, 64], [72, 64], [75, 66.5], [78, 64]], 0.9, shade)}
          {look.mark === 2 && <g {...LINE} stroke={shade} strokeWidth="1.700"><path d="M45.500 70.500c-1.500 1.500-1.500 3.500 0 5M74.500 70.500c1.500 1.500 1.500 3.500 0 5" /></g>}
          {look.mark === 3 && <circle cx="70" cy="69" r="1.200" fill={INK} />}
          {look.glasses > 0 && (
            <g {...LINE} stroke={look.glasses === 3 ? "#17130f" : look.glasses === 4 ? "#6b4a2e" : "#33302c"} strokeWidth={look.glasses === 3 ? 3 : 1.8}>
              {look.glasses === 1 ? <><circle cx="48.500" cy="56.500" r="8.800" /><circle cx="71.500" cy="56.500" r="8.800" /></> : look.glasses === 4 ? <path d="M39.500 53c0-3 18-3 18 0 0 8-4 11-9 11s-9-3-9-11ZM62.500 53c0-3 18-3 18 0 0 8-4 11-9 11s-9-3-9-11Z" /> : <><rect x="39.500" y="49.500" width="18" height="14" rx="4" /><rect x="62.500" y="49.500" width="18" height="14" rx="4" /></>}
              <path d="M57.500 55c1.500-1.200 3.500-1.200 5 0M39.500 54.500L33.500 53M80.500 54.500l6-1.500" />
            </g>
          )}
          {look.extra === 1 && !covered && dots([[33, 64], [87, 64]], 1.8, GOLD)}
          {look.extra === 2 && !covered && <g {...LINE} stroke={GOLD} strokeWidth="1.700"><circle cx="32.500" cy="68" r="4.500" /><circle cx="87.500" cy="68" r="4.500" /></g>}
          {look.extra === 3 && <><path d="M31 55C29 30 42 17 60 17s31 13 29 38" {...LINE} stroke="#23272f" strokeWidth="4.500" /><rect x="25.500" y="50" width="9" height="17" rx="4.500" fill="#23272f" /><rect x="85.500" y="50" width="9" height="17" rx="4.500" fill="#23272f" /><rect x="27" y="54" width="2.500" height="9" rx="1.200" fill={GOLD} /><rect x="90.500" y="54" width="2.500" height="9" rx="1.200" fill={GOLD} /></>}
          {look.extra === 4 && <><path d="M31.500 41C31 22 43 14 60 14s29 8 28.500 27c-8-5-18-7-28.500-7s-20.500 2-28.500 7Z" fill="#23272f" /><path d="M36 39.500c14-7.500 34-7.500 48 0 5 2.500 7 5 6 6.500-18-6-42-6-60 0-1-1.500 1-4 6-6.500Z" fill="#363c47" /><path d="M55 21h10v7l-5 4-5-4Z" fill={GOLD} /></>}
          {look.extra === 6 && <g transform="rotate(-28 90 50)"><path d="M84 46h20v4.500H84z" fill={GOLD} /><path d="M84 46l-5 2.200 5 2.300Z" fill="#ecd3ac" /><path d="M104 46h3.500v4.500H104z" fill="#c0635a" /></g>}
          {look.extra === 7 && <><path d="M38 24v13c12-6.500 32-6.500 44 0V24Z" fill="#17130f" /><path d="M60 5l39 14.500L60 34 21 19.500Z" fill="#26242a" /><path d="M60 19.500l30 4v13" {...LINE} stroke={GOLD} strokeWidth="1.700" /><path d="M88 35h4l1 9h-6Z" fill={GOLD} /></>}
        </g>
      </g>
      <Frame n={look.frame} />
    </svg>
  );
});
