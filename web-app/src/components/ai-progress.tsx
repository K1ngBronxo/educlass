"use client";

import { useEffect, useState } from "react";

import {
  type AITaskKind,
  EXPECTED_MS,
  computeProgressPct,
  stageCaptionFor,
  taskKindForJobId,
} from "@/lib/ai-progress-math";

export { type AITaskKind, computeProgressPct, stageCaptionFor, taskKindForJobId };

export function AIProgressBar({
  label,
  kind = "studio",
  startedAt,
  hint,
  className = "",
}: {
  label: string;
  kind?: AITaskKind;
  startedAt?: number;
  hint?: string;
  className?: string;
}) {
  const [anchor] = useState(() => startedAt ?? Date.now());
  const effectiveStart = startedAt ?? anchor;
  const expected = EXPECTED_MS[kind] ?? 6000;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  const elapsed = Math.max(0, now - effectiveStart);
  const pct = computeProgressPct(elapsed, expected);
  const stepText = stageCaptionFor(kind, pct);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`grid gap-2.5 rounded-2xl border border-line bg-wash p-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[15px] font-semibold text-ink">{label}</span>
        <span className="shrink-0 rounded-full bg-bg px-2.5 py-0.5 text-[12px] font-semibold text-ink tabular-nums">
          {pct}%
        </span>
      </div>
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-press">
        <div
          className="h-full rounded-full bg-ink transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gold/45 transition-[width] duration-300 ease-out"
          style={{ width: `${Math.min(100, pct + 8)}%`, clipPath: `inset(0 0 0 ${Math.max(0, pct - 14)}%)` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-2">
        <span>{stepText}</span>
        <span className="tabular-nums text-ink-3">{Math.max(1, Math.floor(elapsed / 1000))}s</span>
      </div>
      {hint && <p className="text-[12px] text-ink-3">{hint}</p>}
    </div>
  );
}

/** Compact thin progress bar rendered inside the floating BackgroundSessionBar pill. */
export function CompactProgressBar({ startedAt, kind = "quiz" }: { startedAt: number; kind?: AITaskKind }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 300);
    return () => clearInterval(id);
  }, []);
  const pct = computeProgressPct(now - startedAt, EXPECTED_MS[kind] ?? 6000);
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg/20">
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] font-semibold tabular-nums opacity-85">{pct}%</span>
    </div>
  );
}
