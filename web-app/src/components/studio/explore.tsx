"use client";
import { useState } from "react";
import { useProfile } from "@/lib/session";
import { useAll } from "@/lib/vault";
import { dayKey, daysBetween } from "@/lib/path";
import { subjectById } from "@/lib/subjects";
import { aggregate, circuit } from "@/lib/studio";
import { Button, SelectField, Field, LinkButton } from "../ui";
import { useAI, Save } from "./shared";
import { saveAs } from "@/lib/report";
const routes = [
  [
    "Build and repair",
    "engineering,robotics,physics,auto_metal,t_vehicle,electrical_electronic",
    "Mechanical engineering, mechatronics or a trade apprenticeship",
    "KNUST",
    "https://www.knust.edu.gh/",
  ],
  [
    "Health and care",
    "biology,chemistry,biomedical,food",
    "Nursing, public health or biomedical science",
    "University of Ghana",
    "https://www.ug.edu.gh/",
  ],
  [
    "Technology",
    "computing,ict,emaths,robotics",
    "Computer science, information systems or software engineering",
    "University of Cape Coast",
    "https://ucc.edu.gh/",
  ],
  [
    "Finance and enterprise",
    "fin_accounting,business,economics",
    "Accounting, procurement or business administration",
    "UPSA",
    "https://upsa.edu.gh/",
  ],
  [
    "Teaching and creativity",
    "literature,art_studio,music,english,performing",
    "Education, communication design or performing arts",
    "University of Education, Winneba",
    "https://uew.edu.gh/",
  ],
  [
    "Practical skills",
    "clothing,living,agric,agriculture,building_wood",
    "Garment making, agricultural technology or construction",
    "Ghana TVET Service",
    "https://gtvets.gov.gh/",
  ],
];
export function Careers() {
  const p = useProfile(),
    [interest, select] = useState(""),
    [grades, set] = useState<number[]>(Array(7).fill(0)),
    ai = useAI();
  const match = (r: string[]) => r[1].split(",").filter((s) => p.subjects.includes(s));
  const value = aggregate(grades.slice(0, 3), grades.slice(3).filter(Boolean));
  return (
    <>
      <SelectField label="What interests you?" value={interest} onChange={(e) => select(e.target.value)}>
        <option value="">Best subject matches first</option>
        {routes.map((r) => (
          <option key={r[0]}>{r[0]}</option>
        ))}
      </SelectField>
      {routes
        .filter((r) => !interest || r[0] === interest)
        .sort((a, b) => match(b).length - match(a).length)
        .map((r) => (
          <section key={r[0]} className="grid gap-2 rounded-3xl bg-wash p-5">
            <h2 className="text-xl">{r[0]}</h2>
            <p>{r[2]}</p>
            {!!match(r).length && (
              <p className="text-sm text-ink-2">
                Related subjects ·{" "}
                {match(r)
                  .map((s) => subjectById(s).name)
                  .join(", ")}
              </p>
            )}
            <a className="font-semibold underline" target="_blank" rel="noreferrer" href={r[4]}>
              Explore {r[3]} ↗
            </a>
          </section>
        ))}
      <h2 className="text-2xl">WASSCE aggregate</h2>
      <p>
        Enter English, Mathematics, the third core required by your programme and three or four eligible electives. The best three
        electives count. Check current requirements with the institution.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {["English", "Mathematics", "Third core", "Elective 1", "Elective 2", "Elective 3", "Elective 4"].map((label, i) => (
          <SelectField
            key={label}
            label={label}
            value={grades[i]}
            onChange={(e) => set(grades.map((g, j) => (i === j ? +e.target.value : g)))}
          >
            <option value={0}>Grade</option>
            {["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"].map((g, j) => (
              <option key={g} value={j + 1}>
                {g}
              </option>
            ))}
          </SelectField>
        ))}
      </div>
      <strong>{value ? "Estimated aggregate · " + value : "Complete six grades"}</strong>
      <Button
        disabled={ai.busy}
        onClick={() =>
          ai.ask(
            "Help me explore Ghanaian careers based on my subjects and interest in " +
              (interest || p.programme) +
              ". Estimated aggregate " +
              (value ?? "unknown") +
              ". Suggest three paths and steps for researching funding, without guessing admission rules, deadlines or cutoffs.",
          )
        }
      >
        Explore my options
      </Button>
      {ai.output}
      <a className="underline" target="_blank" rel="noreferrer" href="https://www.scholarships.gov.gh/">
        Ghana Scholarships Secretariat ↗
      </a>
    </>
  );
}
export function Recap() {
  const [days, set] = useState(7);
  const today = dayKey(),
    inside = (key: string) => {
      const delta = daysBetween(key, today);
      return delta >= 0 && delta < days;
    };
  const activity = useAll("activity").filter((a) => inside(a.id) && a.seconds > 0);
  const attempts = useAll("attempt").filter((a) => inside(dayKey(a.at))),
    topics = useAll("topic");
  const studied = topics.filter((t) => t.lastStudied && inside(dayKey(t.lastStudied)));
  const subjects = [...new Set(studied.map((t) => t.subjectId))];
  const stats = [
    [Math.floor(activity.reduce((sum, a) => sum + a.seconds, 0) / 60), "Study minutes"],
    [activity.length, "Active days"],
    [attempts.length, "Questions"],
    [attempts.filter((a) => a.answer === a.chosen).length, "Correct"],
    [studied.length, "Topics studied"],
    [studied.filter((t) => (t.mastery ?? 0) >= 0.8).length, "At mastery"],
  ] as const;
  async function share() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1200;
    const c = canvas.getContext("2d")!,
      theme = getComputedStyle(document.body);
    c.fillStyle = theme.backgroundColor === "rgba(0, 0, 0, 0)" ? "#000" : theme.backgroundColor;
    c.fillRect(0, 0, 1080, 1200);
    c.fillStyle = theme.color;
    c.font = "bold 65px sans-serif";
    c.fillText("EduClass", 85, 135);
    c.font = "42px sans-serif";
    c.fillText("My last " + days + " days · " + today, 85, 220);
    stats.forEach(([v, l], i) => {
      const x = 85 + (i % 2) * 490,
        y = 420 + Math.floor(i / 2) * 260;
      c.font = "bold 96px sans-serif";
      c.fillText(String(v), x, y);
      c.font = "38px sans-serif";
      c.fillText(l, x, y + 68);
    });
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "educlass.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      saveAs(blob, "educlass-recap.png");
    });
  }
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[7, 30, 365].map((d) => (
          <Button key={d} look={days === d ? "solid" : "soft"} onClick={() => set(d)}>
            {d} days
          </Button>
        ))}
      </div>
      <section className="rounded-3xl bg-ink p-6 text-bg">
        <h2 className="text-2xl">My last {days} days</h2>
        <div className="mt-6 grid grid-cols-2 gap-6">
          {stats.map(([v, l]) => (
            <div key={l}>
              <strong className="block text-3xl">{v}</strong>
              {l}
            </div>
          ))}
        </div>
      </section>
      {subjects.map((id) => (
        <p key={id}>
          {subjectById(id).name} · {studied.filter((t) => t.subjectId === id).length} topics studied
        </p>
      ))}
      <Button onClick={share}>Share or download recap</Button>
      <p className="text-sm text-ink-2">Only the six totals and date appear on the image.</p>
    </>
  );
}
export function Lab() {
  const [mode, select] = useState("Circuit"),
    [a, setA] = useState(10),
    [b, setB] = useState(20),
    [v, setV] = useState(6),
    [parallel, toggle] = useState(false),
    ai = useAI();
  const wire = circuit(v, a, b, parallel),
    angle = (b * Math.PI) / 180,
    speed = a,
    gravity = v,
    range = (speed ** 2 * Math.sin(2 * angle)) / gravity,
    height = (speed * Math.sin(angle)) ** 2 / (2 * gravity);
  const text =
    mode === "Circuit"
      ? v +
        " V · " +
        a +
        " Ω and " +
        b +
        " Ω in " +
        (parallel ? "parallel" : "series") +
        " · " +
        wire.resistance.toFixed(2) +
        " Ω total · " +
        wire.current.toFixed(3) +
        " A · " +
        wire.power.toFixed(2) +
        " W"
      : mode === "Motion"
        ? speed +
          " m/s at " +
          b +
          "° · gravity " +
          gravity +
          " m/s² · range " +
          range.toFixed(2) +
          " m · peak " +
          height.toFixed(2) +
          " m"
        : "Right triangle · sides " + a + " and " + b + " · hypotenuse " + Math.hypot(a, b).toFixed(2) + " · area " + (a * b) / 2;
  const slider = (label: string, n: number, max: number, change: (n: number) => void) => (
    <label className="grid gap-2">
      {label} · {n}
      <input
        className="w-full accent-current"
        type="range"
        min={1}
        max={max}
        value={n}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
  const scale = 290 / Math.max(range, height * 2, 1);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {["Circuit", "Motion", "Geometry"].map((s) => (
          <Button
            key={s}
            look={mode === s ? "solid" : "soft"}
            onClick={() => {
              select(s);
              ai.set("");
            }}
          >
            {s}
          </Button>
        ))}
      </div>
      <div className="rounded-3xl bg-wash p-4">
        <svg
          viewBox="0 0 340 200"
          role="img"
          aria-label={text}
          className="w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {mode === "Circuit" ? (
            <>
              <path
                d={
                  parallel
                    ? "M30 95V35H145M195 35H308V165H30V110M30 72H145M195 72H308"
                    : "M30 95V35H145M195 35H308V165H195M145 165H30V110"
                }
              />
              <path d="M14 95H46M21 110H39" />
              <rect x="145" y="35" width="50" height="14" transform="translate(0 -7)" />
              <rect x="145" y={parallel ? 65 : 158} width="50" height="14" />
              <g fill="currentColor" stroke="none" textAnchor="middle">
                <text x="170" y="20">
                  {a} Ω
                </text>
                <text x="170" y={parallel ? 103 : 150}>
                  {b} Ω
                </text>
                <text x="74" y="108">
                  {v} V
                </text>
              </g>
            </>
          ) : mode === "Motion" ? (
            <>
              <path d="M20 175H325" />
              <path d={"M20 175 q" + (range * scale) / 2 + " " + -height * scale * 2 + " " + range * scale + " 0"} />
              <circle cx={20 + (range * scale) / 2} cy={175 - height * scale} r="5" fill="currentColor" />
            </>
          ) : (
            <path d={"M40 175h" + a * 3 + "L40 " + (175 - b * 1.8) + "Z M52 175v-12h-12"} />
          )}
        </svg>
        <strong>{text}</strong>
      </div>
      {mode === "Circuit" && (
        <Button look="soft" onClick={() => toggle(!parallel)}>
          Switch to {parallel ? "series" : "parallel"}
        </Button>
      )}
      {slider(mode === "Circuit" ? "R1 (Ω)" : mode === "Motion" ? "Speed (m/s)" : "Base", a, 85, setA)}
      {slider(mode === "Circuit" ? "R2 (Ω)" : mode === "Motion" ? "Launch angle (°)" : "Height", b, 89, setB)}
      {mode !== "Geometry" && slider(mode === "Circuit" ? "Voltage (V)" : "Gravity (m/s²)", v, 24, setV)}
      <p>
        {mode === "Circuit"
          ? "Ideal DC circuit. Change one resistor and predict the current."
          : mode === "Motion"
            ? "Level ground without air resistance. Which angle gives the greatest range?"
            : "Diagram is illustrative. Try 3 and 4 to check Pythagoras."}
      </p>
      <Button
        disabled={ai.busy}
        onClick={() =>
          ai.ask("Teach me the formula behind this simulation. Explain the result and suggest one experiment: " + text)
        }
      >
        Explain this result
      </Button>
      {ai.output}
      <Save title={mode + " experiment"} subject={mode === "Geometry" ? "core_maths" : "physics"} text={text} />
    </>
  );
}
