"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { tick } from "@/lib/sound";

export const YOUNGEST = 11;
export const OLDEST = 30;
const STEP = 12; // degrees between two ages
const NOTCHES = 5; // clicks between two ages
const clamp = (v: number) => Math.max(YOUNGEST, Math.min(OLDEST, v));
export const ageText = (age: number) => (age >= OLDEST ? `${OLDEST} or older` : String(age));

const YEARS = Array.from({ length: OLDEST - YOUNGEST + 1 }, (_, i) => YOUNGEST + i);
const TICKS = Array.from({ length: (OLDEST - YOUNGEST) * NOTCHES + 1 }, (_, i) => i);

/** A weighted wheel you roll with a finger, a mouse, a scroll or the arrow keys. It clicks on every notch. */
export function AgeDial({ value, onChange, label }: { value: number; onChange: (age: number) => void; label: string }) {
  const reduced = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const at = useMotionValue(value);
  const rotate = useTransform(at, (v) => -(v - YOUNGEST) * STEP);
  const [shown, setShown] = useState(value);
  const notch = useRef(Math.round(value * NOTCHES));
  const drag = useRef<{ x: number; from: number; moved: boolean; trail: { x: number; t: number }[] } | null>(null);
  const report = useRef(onChange);
  report.current = onChange;

  useEffect(
    () =>
      at.on("change", (v) => {
        const n = Math.round(v * NOTCHES);
        if (n !== notch.current) {
          notch.current = n;
          tick(n % NOTCHES === 0);
        }
        setShown(clamp(Math.round(v)));
      }),
    [at],
  );

  const settle = (age: number, velocity = 0) => {
    const to = clamp(Math.round(age));
    if (reduced) at.jump(to);
    else animate(at, to, { type: "spring", stiffness: 170, damping: 24, mass: 0.9, velocity });
    if (reduced) setShown(to);
    report.current(to);
  };
  const settleRef = useRef(settle);
  settleRef.current = settle;

  // It rolls into place when it appears, so it is clear that it turns.
  useEffect(() => {
    if (reduced) return;
    at.jump(clamp(value + 4));
    notch.current = Math.round(at.get() * NOTCHES);
    const run = animate(at, value, { type: "spring", stiffness: 60, damping: 17, delay: 0.25 });
    return () => run.stop();
    // Only once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let rest: ReturnType<typeof setTimeout>;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      at.stop();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      at.set(clamp(at.get() + Math.max(-1, Math.min(1, delta / 110))));
      clearTimeout(rest);
      rest = setTimeout(() => settleRef.current(at.get()), 130);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(rest);
    };
  }, [at]);

  /** How many ages a sideways movement of `dx` pixels is worth at the rim. */
  const ages = (dx: number) => {
    const radius = (box.current?.offsetWidth ?? 400) * 0.75;
    return ((dx / radius) * 180) / Math.PI / STEP;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const now = clamp(Math.round(at.get()));
    const to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, PageUp: now + 5, PageDown: now - 5, Home: YOUNGEST, End: OLDEST }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    settle(to);
  };

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={YOUNGEST}
      aria-valuemax={OLDEST}
      aria-valuenow={shown}
      aria-valuetext={ageText(shown)}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        at.stop();
        drag.current = { x: e.clientX, from: at.get(), moved: false, trail: [{ x: e.clientX, t: e.timeStamp }] };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 5) d.moved = true;
        if (!d.moved) return;
        d.trail = [...d.trail.slice(-5), { x: e.clientX, t: e.timeStamp }];
        const raw = d.from - ages(dx);
        const over = raw - clamp(raw);
        at.set(clamp(raw) + over * 0.25);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        if (!d.moved) {
          // A tap on a number rolls to it.
          const r = e.currentTarget.getBoundingClientRect();
          return settle(at.get() + ages(e.clientX - r.left - r.width / 2));
        }
        const first = d.trail[0];
        const span = Math.max(16, e.timeStamp - first.t);
        const speed = -ages(e.clientX - first.x) / (span / 1000);
        settle(at.get() + speed * 0.22, speed);
      }}
      onPointerCancel={() => {
        drag.current = null;
        settle(at.get());
      }}
      className="relative mx-auto aspect-[4/3] w-full max-w-[520px] cursor-grab touch-pan-y overflow-hidden rounded-[32px] select-none active:cursor-grabbing"
    >
      <div
        aria-hidden="true"
        className="absolute top-[7%] left-1/2 aspect-square w-[150%] -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent_17%,#000_34%,#000_66%,transparent_83%)]"
      >
        <motion.svg viewBox="-100 -100 200 200" className="size-full" style={{ rotate }}>
          <circle r="99" fill="none" stroke="var(--line)" strokeWidth=".5" />
          {TICKS.map((i) => {
            const whole = i % NOTCHES === 0;
            return (
              <line
                key={i}
                y1={-97}
                y2={whole ? -87 : -92.5}
                stroke={whole ? "var(--ink)" : "var(--edge)"}
                strokeWidth={whole ? 1 : 0.55}
                strokeLinecap="round"
                transform={`rotate(${(i / NOTCHES) * STEP})`}
              />
            );
          })}
          {YEARS.map((y) => (
            <text
              key={y}
              y={-75}
              textAnchor="middle"
              fontSize="8"
              fontWeight="600"
              fill={y === shown ? "var(--ink)" : "var(--ink-3)"}
              className="font-display"
              transform={`rotate(${(y - YOUNGEST) * STEP})`}
            >
              {y === OLDEST ? `${y}+` : y}
            </text>
          ))}
        </motion.svg>
      </div>
      <span aria-hidden="true" className="absolute top-[2.5%] left-1/2 h-[14%] w-1 -translate-x-1/2 rounded-full bg-ink ring-4 ring-bg" />
      <p aria-hidden="true" className="absolute inset-x-0 bottom-[2%] text-center font-display leading-none font-semibold tracking-[-0.05em] tabular-nums">
        <span key={shown} className="nudge inline-block text-[clamp(7rem,34vw,11.5rem)]">
          {shown}
          {shown === OLDEST && <span className="align-super text-[0.4em]">+</span>}
        </span>
      </p>
    </div>
  );
}
