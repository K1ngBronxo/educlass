import { useState, useEffect } from "react";
import { readFormula } from "@/lib/formula";
import type { Tool } from "@/lib/toolkit";
import { GraphView } from "../visuals";
import { Board, MindMap, Pdf } from "./notes";
import { Reader, Timer, Sound } from "./focus";

export default function Panel({
  tool,
  seed,
  onRun,
  onFinish,
}: {
  tool: Tool;
  seed: string;
  onFinish: () => void;
  onRun: (v: boolean) => void;
}) {
  switch (tool) {
    case "calc":
    case "graph":
      return <MathPad graph={tool === "graph"} seed={seed} />;
    case "units":
      return <Units />;
    case "lab":
      return <Lab />;
    case "board":
      return <Board />;
    case "map":
      return <MindMap seed={seed} />;
    case "pdf":
      return <Pdf />;
    case "read":
      return <Reader seed={seed} onRun={onRun} />;
    case "timer":
      return <Timer onFinish={onFinish} onRun={onRun} />;
    case "sound":
      return <Sound onRun={onRun} />;
  }
}
function format(n: number) {
  return Number.isFinite(n) ? String(Number(n.toPrecision(10))) : "Undefined";
}
function MathPad({ seed, graph }: { seed: string; graph: boolean }) {
  const [expr, set] = useState("");
  const [x, move] = useState(0);
  const [degrees, setDegrees] = useState(true);
  useEffect(() => set(seed.slice(0, 200) || (graph ? "x^2 - 4" : "")), [seed, graph]);
  const f = /\d*\.\d*\./.test(expr) ? null : readFormula(expr, { degrees }),
    y = f?.(x) ?? NaN;
  const variable = graph || expr.replaceAll("exp", "").includes("x");
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div role="group" aria-label="Angle unit" className="inline-flex rounded-full bg-wash p-0.5 text-xs font-semibold">
          {(["DEG", "RAD"] as const).map((unit) => {
            const active = unit === "DEG" ? degrees : !degrees;
            return (
              <button
                key={unit}
                type="button"
                aria-pressed={active}
                onClick={() => setDegrees(unit === "DEG")}
                className={`rounded-full px-3 py-1 transition-colors ${active ? "bg-ink text-bg" : "text-ink-2 hover:text-ink"}`}
              >
                {unit}
              </button>
            );
          })}
        </div>
      </div>
      <input
        aria-label="Expression"
        maxLength={200}
        placeholder="sqrt(81) + 3"
        value={expr}
        onChange={(e) => set(e.target.value)}
      />
      <output>{!expr ? "0" : !f ? "Check expression" : (variable ? "y = " : "") + format(y)}</output>
      {graph && f && (
        <GraphView
          xMin={-6}
          xMax={6}
          curves={[{ name: expr, formula: expr }]}
          marks={Number.isFinite(y) ? [{ x, y, label: "P" }] : []}
        />
      )}
      {variable && (
        <label>
          x = {x}
          <input type="range" min="-6" max="6" step=".1" value={x} onChange={(e) => move(+e.target.value)} />
        </label>
      )}
      <div className="grid grid-cols-5 gap-1">
        {[
          "sin",
          "cos",
          "tan",
          "ln",
          "log",
          "7",
          "8",
          "9",
          "÷",
          "√",
          "4",
          "5",
          "6",
          "×",
          "^",
          "1",
          "2",
          "3",
          "−",
          "π",
          "0",
          ".",
          "(",
          ")",
          "+",
          "C",
          "⌫",
          "x",
          "e",
          "=",
        ].map((key) => (
          <button
            key={key}
            onClick={() => {
              if (key === "C") set("");
              else if (key === "⌫") set(expr.slice(0, -1));
              else if (key === "=") {
                if (Number.isFinite(y)) set(format(y).replace("e", "*10^"));
              } else set((expr + (key === "√" ? "sqrt(" : key.length > 1 ? key + "(" : key)).slice(0, 200));
            }}
          >
            {key}
          </button>
        ))}
      </div>
      <p>
        Angles in {degrees ? "degrees" : "radians"}
        {graph && degrees ? " (graph plots curves in radians)" : ""}. Use ^ for powers.
      </p>
    </>
  );
}
const scales: Record<string, Record<string, number>> = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254 },
  Mass: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237 },
  Volume: { L: 1, mL: 0.001, "m³": 1000 },
  Speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704 },
  Time: { s: 1, min: 60, h: 3600 },
  Temperature: { "°C": 1, "°F": 5 / 9, K: 1 },
};
const offset = (u: string) => (u === "°F" ? 32 : u === "K" ? 273.15 : 0);
function Units() {
  const [group, choose] = useState("Length"),
    [value, set] = useState("1");
  const [from, a] = useState("m"),
    [to, b] = useState("km");
  const scale = scales[group],
    keys = Object.keys(scale);
  const result = ((+value - offset(from)) * scale[from]) / scale[to] + offset(to);
  return (
    <>
      <select
        aria-label="Measurement"
        value={group}
        onChange={(e) => {
          const g = e.target.value;
          choose(g);
          const [u, v] = Object.keys(scales[g]);
          a(u);
          b(v);
        }}
      >
        {Object.keys(scales).map((g) => (
          <option key={g}>{g}</option>
        ))}
      </select>
      <input aria-label="Value" type="number" value={value} onChange={(e) => set(e.target.value)} />
      <div className="flex gap-2">
        {[from, to].map((u, i) => (
          <select aria-label={i ? "To" : "From"} key={i} value={u} onChange={(e) => (i ? b : a)(e.target.value)}>
            {keys.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        ))}
      </div>
      <output>{value ? format(result) + " " + to : "—"}</output>
      <button
        onClick={() => {
          a(to);
          b(from);
        }}
      >
        Swap units
      </button>
    </>
  );
}

function Lab() {
  const [tab, select] = useState(0),
    [n, set] = useState(5);
  const period = 2 * Math.PI * Math.sqrt(n / 9.81);
  const length = 45 + 6 * n;
  return (
    <>
      <select
        aria-label="Experiment"
        value={tab}
        onChange={(e) => {
          select(+e.target.value);
          set(5);
        }}
      >
        {["Physics · Pendulum", "Chemistry · pH", "Biology · Cell division"].map((t, i) => (
          <option value={i} key={t}>
            {t}
          </option>
        ))}
      </select>
      {tab === 0 ? (
        <>
          <svg viewBox="0 0 300 155" aria-label="Pendulum" className="w-full rounded-2xl bg-wash">
            <path d="M100 16H200" stroke="currentColor" strokeWidth="3" />
            <g
              className="motion-safe:animate-[swing_ease-in-out_infinite_alternate]"
              style={{ transformOrigin: "150px 16px", animationDuration: period / 2 + "s" }}
            >
              <path d={"M150 16v" + length} stroke="currentColor" strokeWidth="2" />
              <circle cx="150" cy={16 + length} r="11" fill="var(--gold)" />
            </g>
          </svg>
          <output>{period.toFixed(2)} s per swing cycle</output>
          <p>Small angles on Earth · T = 2π√(L / 9.81). What happens when you quadruple the length?</p>
        </>
      ) : tab === 1 ? (
        <>
          <div className="mx-auto flex h-36 w-28 items-end overflow-hidden rounded-b-3xl border-4 border-t-0 border-ink">
            <div className="h-24 w-full" style={{ backgroundColor: "hsl(" + n * 19 + " 75% 52%)" }} />
          </div>
          <output>{n === 7 ? "Neutral" : n < 7 ? "Acidic" : "Alkaline"}</output>
          <p>
            Illustrative indicator at 25 °C. Approximate hydrogen ion concentration = 10^{-n} mol/L. Each pH step
            changes it tenfold.
          </p>
        </>
      ) : (
        <>
          <div className="flex flex-wrap justify-center gap-1 rounded-2xl bg-wash p-4">
            {Array.from({ length: 2 ** n }, (_, i) => (
              <span key={i} className="size-3 rounded-full bg-gold ring-1 ring-ink" />
            ))}
          </div>
          <output>{2 ** n} cells</output>
          <p>
            Idealised mitosis from a single cell. Each round doubles the number of cells if all divide and survive.
          </p>
        </>
      )}
      <label>
        {["Length (m)", "pH", "Rounds"][tab]} · {n}
        <input
          type="range"
          min={tab === 0 ? 1 : 0}
          max={[12, 14, 8][tab]}
          value={n}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    </>
  );
}
