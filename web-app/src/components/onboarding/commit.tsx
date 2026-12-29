"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { settle, tick } from "@/lib/sound";

const KNOB = 56;
const PAD = 6;

/** Slide to agree. A tap or Enter does the same, for anyone who cannot drag. */
export function SlideToCommit({ label, onCommit }: { label: string; onCommit: () => void }) {
  const reduced = useReducedMotion() ?? false;
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [end, setEnd] = useState(0);
  const [done, setDone] = useState(false);
  const dragged = useRef(false);
  const notch = useRef(0);
  const words = useTransform(x, (v) => (end ? Math.max(0, 1 - (v / end) * 1.6) : 1));
  const fill = useTransform(x, (v) => `inset(0 ${Math.max(0, end - v)}px 0 0 round 999px)`);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setEnd(el.offsetWidth - KNOB - PAD * 2));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(
    () =>
      x.on("change", (v) => {
        const n = Math.round(v / 14);
        if (n !== notch.current) {
          notch.current = n;
          tick(false);
        }
      }),
    [x],
  );

  const commit = () => {
    if (done) return;
    setDone(true);
    settle();
    animate(x, end, reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 });
    setTimeout(onCommit, reduced ? 150 : 620);
  };

  return (
    <div ref={track} className="relative h-17 w-full overflow-hidden rounded-full bg-wash ring-1 ring-line">
      <motion.span aria-hidden="true" style={{ clipPath: fill }} className="absolute inset-0 bg-ink" />
      <motion.span aria-hidden="true" style={{ opacity: words }} className="absolute inset-0 grid place-items-center pl-12 text-[17px] font-semibold">
        {label}
      </motion.span>
      <motion.button
        type="button"
        aria-label={label}
        drag={done ? false : "x"}
        dragConstraints={{ left: 0, right: end }}
        dragElastic={0.03}
        dragMomentum={false}
        style={{ x, width: KNOB, height: KNOB, left: PAD, top: PAD }}
        onDragStart={() => {
          dragged.current = true;
        }}
        onDragEnd={() => {
          if (x.get() > end * 0.78) commit();
          else animate(x, 0, { type: "spring", stiffness: 320, damping: 30 });
          setTimeout(() => (dragged.current = false), 60);
        }}
        onClick={() => !dragged.current && commit()}
        className="absolute grid cursor-grab touch-none place-items-center rounded-full bg-ink text-bg ring-2 ring-bg active:cursor-grabbing"
      >
        {done ? <Check className="size-6" strokeWidth={2.6} /> : <ArrowRight className="size-6" />}
      </motion.button>
    </div>
  );
}

/** Sixty marks, one for each minute of the hour. The ones you have promised are filled in. */
export function MinuteDial({ minutes }: { minutes: number }) {
  return (
    <div className="relative mx-auto aspect-square w-[min(72vw,320px)]">
      <svg viewBox="-100 -100 200 200" className="size-full" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 6})`}>
            <line y1="-94" y2="-80" stroke="var(--line)" strokeWidth="3.4" strokeLinecap="round" />
            {i < minutes && (
              <motion.line
                y1="-94"
                y2="-80"
                stroke="var(--ink)"
                strokeWidth="3.4"
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.15 + i * 0.016, duration: 0.18 }}
              />
            )}
          </g>
        ))}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-[88px] leading-[0.9] font-semibold tracking-[-0.04em] tabular-nums">{minutes}</span>
        <span className="text-[17px] text-ink-2">minutes a day</span>
      </p>
    </div>
  );
}
