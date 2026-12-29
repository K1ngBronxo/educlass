import katex from "katex";

const pen = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Rule({ rows }: { rows: number[] }) {
  return (
    <span className="grid gap-[0.7em]">
      {rows.map((w, i) => (
        <span key={i} className="block h-px bg-current opacity-35" style={{ width: `${w}%` }} />
      ))}
    </span>
  );
}

const Formula = ({ tex }: { tex: string }) => (
  <span className="block" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />
);

export interface SheetArt {
  title: string;
  art: React.ReactNode;
}

/** The papers in the opening scene: real topics from the SHS syllabus. */
export const SHEETS: SheetArt[] = [
  {
    title: "Turning points",
    art: (
      <>
        <svg viewBox="0 0 120 84" {...pen}>
          <path d="M8 72H112M22 80V6" strokeWidth="1" opacity=".5" />
          <path d="M14 76C30 -14 46 -6 62 40S92 92 108 8" />
          <circle cx="40" cy="13" r="2.6" fill="currentColor" />
          <circle cx="82" cy="65" r="2.6" fill="currentColor" />
        </svg>
        <Formula tex="\frac{dy}{dx}=0" />
      </>
    ),
  },
  {
    title: "Osmosis",
    art: (
      <>
        <svg viewBox="0 0 120 84" {...pen}>
          <path d="M14 12V74H106V12" />
          <path d="M60 24V74" strokeDasharray="3 5" />
          <path d="M14 34H60M60 24H106" strokeWidth="1" />
          {[[26, 48], [42, 62], [36, 42], [76, 40], [92, 52], [80, 62], [96, 36], [70, 52], [88, 66]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="currentColor" stroke="none" />
          ))}
          <path d="M46 52H72M66 47L72 52L66 57" />
        </svg>
        <Rule rows={[92, 70]} />
      </>
    ),
  },
  {
    title: "Demand and supply",
    art: (
      <svg viewBox="0 0 120 96" {...pen}>
        <path d="M18 8V84H112" />
        <path d="M30 18L98 74M30 74L98 18" />
        <path d="M64 46V84M64 46H18" strokeDasharray="2 5" strokeWidth="1.4" />
        <g fill="currentColor" stroke="none" fontSize="10" fontFamily="var(--font-body)">
          <text x="101" y="20">S</text>
          <text x="101" y="79">D</text>
          <text x="6" y="14">P</text>
          <text x="106" y="95">Q</text>
        </g>
      </svg>
    ),
  },
  {
    title: "Circle theorems",
    art: (
      <>
        <svg viewBox="0 0 120 88" {...pen}>
          <circle cx="60" cy="44" r="38" />
          <path d="M30 67.5L60 6L90 67.5" />
          <path d="M30 67.5L60 44L90 67.5" />
          <path d="M55.4 16A11 11 0 0 0 64.6 16" strokeWidth="1.4" />
          <circle cx="60" cy="44" r="2" fill="currentColor" />
        </svg>
        <Formula tex="\angle AOB = 2\,\angle ACB" />
      </>
    ),
  },
  {
    title: "Projectile motion",
    art: (
      <>
        <svg viewBox="0 0 120 70" {...pen}>
          <path d="M6 62H114" strokeWidth="1" opacity=".5" />
          <path d="M12 62Q60 -36 108 62" />
          <path d="M12 62L32 26M24 30L32 26L33 35" />
          <path d="M60 13V62" strokeDasharray="2 5" strokeWidth="1.4" />
        </svg>
        <Formula tex="R=\frac{u^2\sin 2\theta}{g}" />
      </>
    ),
  },
  {
    title: "Arms of government",
    art: (
      <svg viewBox="0 0 120 92" {...pen}>
        <rect x="36" y="6" width="48" height="20" rx="3" />
        <path d="M60 26V44M22 58V44H98V58M60 44V58" />
        <rect x="4" y="58" width="34" height="28" rx="3" />
        <rect x="43" y="58" width="34" height="28" rx="3" />
        <rect x="82" y="58" width="34" height="28" rx="3" />
        <path d="M12 68H30M12 76H24M51 68H69M51 76H63M90 68H108M90 76H102" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    title: "The mole",
    art: (
      <>
        <Formula tex="n=\frac{m}{M}" />
        <Rule rows={[96, 88, 60]} />
        <Formula tex="\text{H}_2\text{O}:\ 18\ \text{g/mol}" />
      </>
    ),
  },
  {
    title: "Comprehension",
    art: (
      <>
        <Rule rows={[100, 94, 98, 72]} />
        <Rule rows={[96, 100, 90, 97, 40]} />
      </>
    ),
  },
];
