"use client";

import { useIsStreaming, useTriggerAction } from "@openuidev/react-lang";
import { motion } from "framer-motion";
import { useId, useMemo, useState } from "react";
import { evalFormulaGrid, readFormula, ticks } from "@/lib/formula";
import { ArrowRight, Bulb, Check, X } from "./icons";
import { Card } from "./shadcn/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./shadcn/accordion";
import { StudyText } from "./study-text";

// Everything here may be drawn while the reply is still arriving, so any list can be short or missing.

const POWERS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", n: "ⁿ", x: "ˣ" };
/** Labels are plain text, so x^2 has to become x² by hand. */
const raised = (t: string) => t.replaceAll("$", "").replace(/\^\{?(-?[\dnx]+)\}?/g, (_, p: string) => [...p].map((c) => POWERS[c]).join(""));

function Frame({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`block min-w-0 max-w-[640px] rounded-[28px] border border-line p-5 md:p-7 ${className}`}>
      {title && <h3 className="mb-4 text-[20px]">{raised(title)}</h3>}
      {children}
    </Card>
  );
}

export function KeyIdeaView({ text = "" }: { text?: string }) {
  return (
    <div className="flex max-w-[640px] items-start gap-3.5 rounded-3xl bg-gold-wash px-5 py-4">
      <Bulb className="mt-0.5 size-6 shrink-0" />
      <StudyText text={text} className="min-w-0 text-[17px] font-medium" />
    </div>
  );
}

export function WorkingView({ title, steps }: { title?: string; steps: { does?: string; maths?: string; why?: string }[] }) {
  return (
    <Frame title={title}>
      <ol>
        {steps.map((s, i) => (
          <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-9 bottom-1 left-[15px] w-0.5 bg-line" />}
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-gold font-display text-[16px] font-semibold text-black">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <StudyText text={s.does ?? ""} className="font-medium" />
              {s.maths && <StudyText text={`$$${s.maths.replace(/^\s*\$+|\$+\s*$/g, "")}$$`} className="mt-1 text-[18px] [&_.katex-display]:my-1! [&_.katex-display]:text-left! [&_.katex-display>.katex]:text-left!" />}
              {s.why && (
                <Accordion type="single" collapsible>
                  <AccordionItem value="reason">
                    <AccordionTrigger className="flex-none gap-2 py-2 text-ink-2">Why this step?</AccordionTrigger>
                    <AccordionContent className="rounded-xl bg-wash p-3 text-[15px]"><StudyText text={s.why} /></AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

const W = 560;
const H = 340;
const BOX = { left: 46, right: 14, top: 14, bottom: 30 };
const DASHES = [undefined, "9 7", "2 7"];
const nice = (n: number) => String(Number(n.toPrecision(4))).replace("-", "−");

export function GraphView({
  title,
  xLabel = "x",
  yLabel = "y",
  xMin = 0,
  xMax = 0,
  curves,
  marks,
}: {
  title?: string;
  xLabel?: string;
  yLabel?: string;
  xMin?: number;
  xMax?: number;
  curves: { name?: string; formula?: string }[];
  marks: { label?: string; x?: number; y?: number }[];
}) {
  const clip = useId();
  const lines = curves.slice(0, 3).map((c) => ({ name: c.name ?? "", formula: c.formula ?? "" }));
  const points = marks.filter((m): m is { label?: string; x: number; y: number } => Number.isFinite(m.x) && Number.isFinite(m.y));
  const shape = JSON.stringify([lines, points, xMin, xMax]);
  const plot = useMemo(() => {
    if (!(xMax > xMin)) return null;
    const drawn = lines.flatMap((l, i) => {
      const ys = evalFormulaGrid(l.formula, xMin, xMax, 241);
      if (!ys) return [];
      const at: [number, number][] = new Array(ys.length);
      for (let k = 0; k < ys.length; k++) at[k] = [xMin + ((xMax - xMin) * k) / 240, ys[k]];
      return [{ ...l, i, at }];
    });
    const ys = drawn.flatMap((l) => l.at.map(([, y]) => y)).filter(Number.isFinite).sort((a, b) => a - b);
    // Curves such as tan x or 1/x shoot off the page, so fit the axis to the part you can read.
    const middle = ys.length ? ys[Math.floor(ys.length * 0.9)] - ys[Math.floor(ys.length * 0.1)] : 0;
    const wild = ys.length > 0 && ys.at(-1)! - ys[0] > middle * 8;
    const seen = [...(wild ? ys.slice(Math.floor(ys.length * 0.06), Math.ceil(ys.length * 0.94)) : ys), ...points.map((p) => p.y)];
    if (!seen.length) return null;
    let lo = Math.min(0, ...seen);
    let hi = Math.max(0, ...seen);
    if (hi === lo) hi = lo + 1;
    const pad = (hi - lo) * 0.08;
    if (lo < 0) lo -= pad;
    hi += pad;
    const px = (x: number) => BOX.left + ((x - xMin) / (xMax - xMin)) * (W - BOX.left - BOX.right);
    const py = (y: number) => H - BOX.bottom - ((y - lo) / (hi - lo)) * (H - BOX.top - BOX.bottom);
    const paths = drawn.map((l) => {
      let pen = "M";
      let last: number | null = null;
      const d = l.at
        .map(([x, y]) => {
          const jump = last !== null && Math.abs(y - last) > (hi - lo) * 1.5;
          last = Number.isFinite(y) ? y : null;
          if (last === null) {
            pen = "M";
            return "";
          }
          const out = `${jump ? "M" : pen}${px(x).toFixed(1)} ${Math.max(-H, Math.min(2 * H, py(y))).toFixed(1)}`;
          pen = "L";
          return out;
        })
        .join("");
      return { name: l.name, i: l.i, d };
    });
    return { px, py, paths, xs: ticks(xMin, xMax, 7), ys: ticks(lo, hi, 7), x0: py(0), y0: xMin <= 0 && xMax >= 0 ? px(0) : BOX.left };
    // `shape` stands for every input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  return (
    <Frame title={title}>
      {plot ? (
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Graph of ${lines.map((l) => l.name).join(" and ") || title}. ${points.map((p) => `${p.label ?? "Point"} at ${nice(p.x)}, ${nice(p.y)}`).join(". ")}`}
            className="block w-full overflow-visible text-[13px] max-sm:text-[19px]"
          >
            <clipPath id={clip}>
              <rect x={BOX.left} y={BOX.top - 6} width={W - BOX.left - BOX.right} height={H - BOX.top - BOX.bottom + 12} />
            </clipPath>
            <g stroke="var(--line)">
              {plot.xs.map((x) => <path key={x} d={`M${plot.px(x)} ${BOX.top}V${H - BOX.bottom}`} />)}
              {plot.ys.map((y) => <path key={y} d={`M${BOX.left} ${plot.py(y)}H${W - BOX.right}`} />)}
            </g>
            <path d={`M${BOX.left} ${plot.x0}H${W - BOX.right}M${plot.y0} ${BOX.top}V${H - BOX.bottom}`} stroke="var(--edge)" strokeWidth="1.5" />
            <g fill="var(--ink-3)">
              {plot.xs.map((x) => <text key={x} x={plot.px(x)} y={H - 8} textAnchor="middle">{nice(x)}</text>)}
              {plot.ys.map((y) => <text key={y} x={BOX.left - 8} y={plot.py(y)} dy=".35em" textAnchor="end">{nice(y)}</text>)}
            </g>
            <g clipPath={`url(#${clip})`} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              {plot.paths.map((p) => <path key={p.i} d={p.d} strokeDasharray={DASHES[p.i]} />)}
            </g>
            {points.map((p, i) => {
              const x = plot.px(p.x);
              const y = plot.py(p.y);
              // Keep the label off the curve: above a slope on its open side, below a lowest point.
              const f = readFormula(lines[0]?.formula ?? "");
              const step = (xMax - xMin) / 40;
              const [before, here, after] = f ? [f(p.x - step), f(p.x), f(p.x + step)] : [0, 0, 0];
              const crossing = lines.filter((l) => Math.abs((readFormula(l.formula)?.(p.x) ?? NaN) - p.y) < 1e-3 + Math.abs(p.y) * 0.01).length > 1;
              const low = before > here && after > here;
              const turn = low || (before < here && after < here);
              const anchor = x > W - 150 ? "end" : crossing ? "start" : x < BOX.left + 60 ? "start" : turn ? "middle" : after > here ? "end" : "start";
              const shift = { end: -12, middle: 0, start: 12 }[anchor] * (crossing ? 1.4 : 1);
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="7" fill="var(--gold)" stroke="var(--ink)" strokeWidth="2.5" />
                  <text x={x + shift} y={crossing ? y : low ? y + 27 : y - 13} dy={crossing ? ".35em" : 0} textAnchor={anchor} fill="var(--ink)" stroke="var(--bg)" strokeWidth="5" paintOrder="stroke" fontWeight="600">
                    {raised(p.label ?? "")}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="mt-3 text-[14px] text-ink-2">
            Across: {xLabel}. Up: {yLabel}.
          </p>
          {plot.paths.length > 0 && (
            <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-medium">
              {plot.paths.map((p) => (
                <li key={p.i} className="flex items-center gap-2">
                  <svg viewBox="0 0 30 6" className="w-7.5" aria-hidden="true">
                    <path d="M2 3H28" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray={DASHES[p.i]} />
                  </svg>
                  {raised(p.name)}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <Waiting what="This graph could not be drawn." />
      )}
    </Frame>
  );
}

function Waiting({ what }: { what: string }) {
  const streaming = useIsStreaming();
  return streaming ? <div className="h-44 rounded-2xl bg-wash" /> : <p className="text-ink-2">{what} Ask your tutor to describe it instead.</p>;
}

export function BarsView({ title, unit = "", labels, values }: { title?: string; unit?: string; labels?: string[]; values?: number[] }) {
  const rows = (labels ?? []).slice(0, 8).flatMap((label, i) => (Number.isFinite(values?.[i]) ? [{ label, value: values![i] }] : []));
  const most = Math.max(...rows.map((r) => Math.abs(r.value)), 0) || 1;
  const show = (n: number) => (/^(GH₵|GHS|\$|£|€|₵)/.test(unit) ? `${unit} ${n.toLocaleString("en-GB")}` : `${n.toLocaleString("en-GB")}${/^[%°]/.test(unit) || !unit ? unit : ` ${unit}`}`);
  return (
    <Frame title={title}>
      <ul className="grid gap-3.5">
        {rows.map((r, i) => (
          <li key={i}>
            <p className="mb-1.5 flex justify-between gap-4 text-[16px]">
              <span className="min-w-0 font-medium">{r.label}</span>
              <span className="shrink-0 tabular-nums">{show(r.value)}</span>
            </p>
            <div className="h-3.5" aria-hidden="true">
              <motion.div
                className="h-full origin-left rounded-full border-2 border-ink bg-gold"
                style={{ width: `${Math.max(2.5, (Math.abs(r.value) / most) * 100)}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ type: "spring", stiffness: 130, damping: 22, delay: i * 0.05 }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function CompareView({ title, columns, rows }: { title?: string; columns?: string[]; rows?: string[][] }) {
  const heads = (columns ?? []).slice(0, 4);
  const lines = (rows ?? []).filter(Array.isArray);
  return (
    <Frame title={title} className="max-w-[760px]">
      {/* On a phone each row becomes a short list, so nothing is cut off or hidden to the side. */}
      <ul className="divide-y divide-line sm:hidden">
        {lines.map((r, i) => (
          <li key={i} className="py-4 first:pt-0 last:pb-0">
            <StudyText text={r[0] ?? ""} className="mb-2 font-display text-[18px] font-semibold" />
            <dl className="grid gap-2">
              {heads.slice(1).map((h, k) => (
                <div key={k} className={`border-l-[3px] pl-3 ${k % 2 ? "border-gold" : "border-ink"}`}>
                  <dt className="text-[14px] text-ink-2">
                    <StudyText text={h ?? ""} />
                  </dt>
                  <dd>
                    <StudyText text={r[k + 1] ?? ""} />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className="max-sm:hidden">
        <table className="w-full border-collapse text-left text-[16px] [&_.prose-study]:wrap-break-word">
          <thead>
            <tr className="border-b-2 border-gold">
              {heads.map((c, i) => (
                <th key={i} scope="col" className="py-2.5 pr-5 align-bottom font-display text-[17px] font-semibold last:pr-0">
                  <StudyText text={c ?? ""} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((r, i) => (
              <tr key={i} className="border-b border-line last:border-0">
                {heads.map((_, k) => (
                  <td key={k} className={`py-3 pr-5 align-top last:pr-0 ${k ? "" : "font-medium"}`}>
                    <StudyText text={r[k] ?? ""} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Frame>
  );
}

export function FlowView({ title, stages }: { title?: string; stages: { name?: string; note?: string }[] }) {
  return (
    <Frame title={title}>
      <ol>
        {stages.map((s, i) => (
          <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
            {i < stages.length - 1 && (
              <svg viewBox="0 0 12 100" preserveAspectRatio="none" className="absolute top-7 bottom-1 left-[4px] h-[calc(100%-2rem)] w-3" aria-hidden="true">
                <path d="M6 0V96" stroke="var(--edge)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            <span aria-hidden="true" className="mt-1 size-5 shrink-0 rounded-full border-[2.5px] border-ink bg-gold" />
            <div className="min-w-0">
              <StudyText text={s.name ?? ""} className="text-[18px] font-semibold" />
              <StudyText text={s.note ?? ""} className="mt-0.5 text-ink-2" />
            </div>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

export function QuickCheckView({ question = "", options, answer, why = "" }: { question?: string; options?: string[]; answer?: number; why?: string }) {
  const streaming = useIsStreaming();
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <Frame>
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-2">Quick check</p>
      <StudyText text={question} className="mb-4 text-[18px] font-medium" />
      <div className="grid gap-2">
        {(options ?? []).map((o, i) => {
          const right = done && i === answer;
          const wrong = done && i === picked && i !== answer;
          return (
            <button
              key={i}
              type="button"
              disabled={streaming || done}
              onClick={() => setPicked(i)}
              className={`press flex min-h-13 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left ${
                right ? "border-yes bg-yes-wash" : wrong ? "border-no bg-no-wash" : done ? "border-line text-ink-2" : "border-edge hover:bg-wash"
              }`}
            >
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-wash text-sm font-semibold">{String.fromCharCode(65+i)}</span>
              <StudyText text={o ?? ""} className="min-w-0 flex-1" />
              {right && <Check className="size-5 shrink-0 text-yes" />}
              {wrong && <X className="size-5 shrink-0 text-no" />}
            </button>
          );
        })}
      </div>
      <div role="status">
        {done && (
          <div className="mt-4">
            <p className="font-semibold">{picked === answer ? "That is right" : "Not quite"}</p>
            <StudyText text={why} className="mt-1 text-ink-2" />
            {picked !== answer && <button className="mt-3 font-semibold underline underline-offset-4" onClick={()=>setPicked(null)}>Try again</button>}
          </div>
        )}
      </div>
    </Frame>
  );
}

export function NextView({ asks }: { asks?: string[] }) {
  const streaming = useIsStreaming();
  const say = useTriggerAction();
  return (
    <div className="flex flex-wrap gap-2">
      {(asks ?? []).filter(Boolean).slice(0, 3).map((a, i) => (
        <button
          key={i}
          type="button"
          disabled={streaming}
          onClick={() => void say(a)}
          className="press group inline-flex min-h-11 items-center gap-2 rounded-full bg-wash px-5 py-2 text-left text-[15px] font-semibold hover:bg-press"
        >
          {a}
          <ArrowRight className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      ))}
    </div>
  );
}
