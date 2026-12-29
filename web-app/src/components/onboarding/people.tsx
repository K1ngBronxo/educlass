"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import type { Style } from "@/lib/types";

const INK = { fill: "none", stroke: "currentColor", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Everyone here is a sheet of paper with a folded corner. */
function Page({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 120 136" className="size-full overflow-visible" aria-hidden="true">
      <path d="M22 8H82L106 32V116Q106 128 94 128H22Q10 128 10 116V20Q10 8 22 8Z" fill="var(--bg)" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M82 8V24Q82 32 90 32H106Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {children}
    </svg>
  );
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0 is calm, 100 is panicking. The whole face follows the number. */
export function MoodPage({ value }: { value: number }) {
  const reduced = useReducedMotion() ?? false;
  const mood = useSpring(value, { stiffness: 220, damping: 22 });
  useEffect(() => {
    if (reduced) mood.jump(value);
    else mood.set(value);
  }, [mood, reduced, value]);

  const mouth = useTransform(mood, (v) => {
    const t = v / 100;
    const bend = mix(13, -8, t);
    const shake = Math.max(0, t - 0.62) * 11;
    const half = mix(21, 16, t);
    let d = "";
    for (let i = 0; i <= 24; i++) {
      const u = i / 12 - 1;
      const y = 88 + bend * (1 - u * u) - bend * 0.4 + shake * Math.sin(u * 9.4);
      d += `${i ? "L" : "M"}${(58 + u * half).toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  });
  const eye = useTransform(mood, [0, 45, 100], [3.6, 5, 8]);
  const pupil = useTransform(mood, [0, 60, 100], [0, 0, 1]);
  const browL = useTransform(mood, (v) => `M${32} ${mix(48, 50, v / 100)}L${47} ${mix(47, 40, v / 100)}`);
  const browR = useTransform(mood, (v) => `M${69} ${mix(47, 40, v / 100)}L${84} ${mix(48, 50, v / 100)}`);
  const drop = useTransform(mood, [66, 84], [0, 1]);
  const tilt = useTransform(mood, [0, 100], [-5, 3]);

  return (
    <motion.div style={{ rotate: tilt }} className="mx-auto w-[clamp(150px,42vw,210px)]">
      <Page>
        <motion.path d={browL} {...INK} />
        <motion.path d={browR} {...INK} />
        <motion.circle cx="40" cy="62" r={eye} fill="currentColor" />
        <motion.circle cx="76" cy="62" r={eye} fill="currentColor" />
        <motion.circle cx="40" cy="62" r="3" fill="var(--bg)" style={{ opacity: pupil }} />
        <motion.circle cx="76" cy="62" r="3" fill="var(--bg)" style={{ opacity: pupil }} />
        <motion.path d={mouth} {...INK} />
        <motion.path d="M95 52C95 52 90 59 90 62.5A5 5 0 0 0 100 62.5C100 59 95 52 95 52Z" fill="currentColor" style={{ opacity: drop }} />
      </Page>
    </motion.div>
  );
}

const TILT: Record<Style, number> = { calm: -4, clear: 0, lively: 6 };

export function TutorPage({ who }: { who: Style }) {
  return (
    <motion.div animate={{ rotate: TILT[who] }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="size-full">
      <Page>
        {who === "calm" && (
          <g {...INK}>
            <path d="M32 62Q40 69 48 62M68 62Q76 69 84 62" />
            <path d="M46 86Q58 94 70 86" />
            <path d="M28 22C36 12 44 32 52 22S66 14 70 22" />
          </g>
        )}
        {who === "clear" && (
          <g {...INK}>
            <circle cx="40" cy="62" r="12.5" />
            <circle cx="77" cy="62" r="12.5" />
            <path d="M52.5 60Q58.5 56 64.5 60" />
            <circle cx="40" cy="62" r="2.2" fill="currentColor" />
            <circle cx="77" cy="62" r="2.2" fill="currentColor" />
            <path d="M47 91H70" />
          </g>
        )}
        {who === "lively" && (
          <g {...INK}>
            <path d="M31 63Q39 52 47 63M69 63Q77 52 85 63" />
            <path d="M41 79H75Q74 101 58 101T41 79Z" fill="currentColor" />
            <path d="M30 25L36 16M45 24L46 14M60 25L56 16" />
          </g>
        )}
      </Page>
    </motion.div>
  );
}
