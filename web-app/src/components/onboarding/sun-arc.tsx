"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import { TIMES } from "@/lib/about";
import { tick } from "@/lib/sound";
import type { StudyTime } from "@/lib/types";

const LAST = TIMES.length - 1;
const STOPS = TIMES.map((_, i) => i);
// Daylight in black and white: first light, full day, dusk, night.
const SKY = ["#4a4a4a", "#e4e4e4", "#ffffff", "#ededed", "#333333", "#000000"];
const LIT = ["#ffffff", "#000000", "#000000", "#000000", "#ffffff", "#ffffff"];
const spot = (v: number) => {
  const a = Math.PI * (0.93 - (v / LAST) * 0.86);
  return { x: 200 + Math.cos(a) * 158, y: 196 - Math.sin(a) * 146 };
};
const ARC = Array.from({ length: 49 }, (_, i) => spot((i / 48) * LAST))
  .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
  .join("");

/** Drag the sun across the day. At night it turns into the moon. */
export function SunArc({ value, onChange }: { value: StudyTime; onChange: (t: StudyTime) => void }) {
  const reduced = useReducedMotion() ?? false;
  const index = TIMES.findIndex((t) => t.id === value);
  const at = useMotionValue(index);
  const svg = useRef<SVGSVGElement>(null);
  const holding = useRef(false);
  const sky = useTransform(at, STOPS, SKY);
  const lit = useTransform(at, STOPS, LIT);
  const x = useTransform(at, (v) => spot(v).x);
  const y = useTransform(at, (v) => spot(v).y);
  const rays = useTransform(at, [3.6, 4.3], [1, 0]);
  const bite = useTransform(at, [3.9, 4.8], [34, 9]);

  useEffect(() => {
    if (holding.current) return;
    if (reduced) at.jump(index);
    else {
      const run = animate(at, index, { type: "spring", stiffness: 190, damping: 24 });
      return () => run.stop();
    }
  }, [at, index, reduced]);

  const choose = (i: number) => {
    const to = Math.max(0, Math.min(LAST, i));
    if (to === index) return;
    tick(true);
    onChange(TIMES[to].id);
  };
  const follow = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 400;
    const a = Math.acos(Math.max(-1, Math.min(1, (px - 200) / 158)));
    const v = Math.max(0, Math.min(LAST, ((0.93 - a / Math.PI) / 0.86) * LAST));
    at.set(v);
    choose(Math.round(v));
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    animate(at, index, reduced ? { duration: 0 } : { type: "spring", stiffness: 190, damping: 24 });
  };

  return (
    <motion.div
      role="slider"
      tabIndex={0}
      aria-label="When you usually study"
      aria-valuemin={0}
      aria-valuemax={LAST}
      aria-valuenow={index}
      aria-valuetext={`${TIMES[index].label}, ${TIMES[index].hours}`}
      onKeyDown={(e) => {
        const to = { ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1, ArrowDown: index - 1, Home: 0, End: LAST }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        choose(to);
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        holding.current = true;
        at.stop();
        follow(e);
      }}
      onPointerMove={(e) => holding.current && follow(e)}
      onPointerUp={release}
      onPointerCancel={release}
      style={{ backgroundColor: sky, color: lit }}
      className="w-full cursor-grab touch-pan-y overflow-hidden rounded-[32px] ring-1 ring-line select-none active:cursor-grabbing"
    >
      <svg ref={svg} viewBox="0 0 400 232" className="block w-full" aria-hidden="true">
        <path d={ARC} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1 7" strokeLinecap="round" opacity=".6" />
        {STOPS.map((i) => (
          <circle key={i} cx={spot(i).x} cy={spot(i).y} r="3" fill="currentColor" opacity=".7" />
        ))}
        {/* A desk by the window: books, and a sheet to write on. */}
        <path d="M0 200H400" stroke="currentColor" strokeWidth="2" />
        <g fill="currentColor">
          <rect x="156" y="189" width="62" height="9" rx="1.5" />
          <rect x="162" y="178" width="54" height="9" rx="1.5" opacity=".75" />
          <rect x="158" y="167" width="58" height="9" rx="1.5" />
          <path d="M232 198L236 172H262L258 198Z" opacity=".35" />
        </g>
        <motion.g style={{ x, y }}>
          <motion.g style={{ opacity: rays }} stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, i) => (
              <line key={i} y1="-26" y2="-33" transform={`rotate(${i * 45})`} />
            ))}
          </motion.g>
          <circle r="19" fill="currentColor" />
          <motion.circle r="17" cy="-6" cx={bite} style={{ fill: sky, opacity: useTransform(rays, (r) => 1 - r) }} />
        </motion.g>
      </svg>
    </motion.div>
  );
}
