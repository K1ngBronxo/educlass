"use client";

import { motion, MotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LinkButton } from "@/components/ui";
import { SHEETS } from "./sheets";

type Pose = [x: number, y: number, z: number, rx: number, ry: number, rz: number];

// Positions are in sheet widths from the centre of the screen, so one set of numbers scales to any size.
const LOOSE_WIDE: Pose[] = [
  [-2.55, -0.72, 0.1, 8, 24, -14],
  [2.5, -0.78, -0.2, -6, -22, 11],
  [-1.7, 1.02, 0.35, 16, 14, 9],
  [1.75, 1.08, 0.3, 14, -16, -10],
  [-0.72, -1.72, -0.5, -22, 8, 6],
  [0.95, -1.74, -0.35, -20, -12, -8],
  [-2.95, 0.85, -0.5, 10, 30, 16],
  [2.95, 0.62, -0.45, 6, -30, -15],
];
const LOOSE_TALL: Pose[] = [
  [-0.95, -1.75, 0.1, 8, 18, -14],
  [0.98, -1.62, 0, -6, -18, 11],
  [-0.92, 1.86, 0.2, 14, 14, 10],
  [0.9, 1.95, 0.25, 12, -14, -10],
  [0.02, -2.25, -0.5, -20, 6, 5],
  [1.35, -2.5, -0.6, -14, -14, -8],
  [-0.1, 2.5, -0.4, 16, 10, -4],
  [1.5, 1.3, -0.7, 6, -28, -15],
];
const COUNT = SHEETS.length + 1;

const stacked = (i: number): Pose => [((i * 7) % 5) * 0.012 - 0.024, 0.32 - i * 0.052, i * 0.012, 58, 0, -32 + ((i * 5) % 7) - 3];

// The path ends at the exam sheet, which turns to face you.
function laidOut(i: number, tall: boolean): Pose {
  if (i === COUNT - 1 && !tall) return [1.95, -0.05, 0.05, 0, -14, 0];
  const t = i / (COUNT - 1) - 0.5;
  return tall ? [t * 1.55, 0.62 - t * 1.9, 0.25 - t * 1.1, 4, -30, 0] : [t * 4.1 - 0.35, 0.5 - t * 0.7, 0.35 - t * 1.2, 4, -34, 0];
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const css = ([x, y, z, rx, ry, rz]: Pose) =>
  `translate(-50%,-50%) translate3d(calc(var(--w)*${x.toFixed(4)}),calc(var(--w)*${y.toFixed(4)}),calc(var(--w)*${z.toFixed(4)})) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
const mix = (a: Pose, b: Pose, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Pose;

function poseAt(i: number, p: number, tall: boolean): Pose {
  const last = i === COUNT - 1;
  // The exam sheet drops straight down onto the finished pile, so it never cuts through it.
  const rest = stacked(i);
  const loose: Pose = last ? [rest[0], rest[1] - 4.4, rest[2] + 2.4, rest[3], 0, rest[5]] : (tall ? LOOSE_TALL : LOOSE_WIDE)[i];
  const gather = smooth(clamp((p - 0.06 - i * 0.012 - (last ? 0.07 : 0)) / 0.3));
  if (gather < 1) {
    const pose = mix(loose, stacked(i), gather);
    if (!last) pose[2] += Math.sin(gather * Math.PI) * 0.5; // lift through the middle of the move
    return pose;
  }
  return mix(stacked(i), laidOut(i, tall), smooth(clamp((p - 0.54 - (COUNT - 1 - i) * 0.014) / 0.26)));
}

function Sheet({ index, progress, tall, still }: { index: number; progress: MotionValue<number>; tall: boolean; still: boolean }) {
  const transform = useTransform(progress, (p) => css(poseAt(index, still ? 1 : p, tall)));
  const sheet = SHEETS[index];
  return (
    <motion.div
      style={{ transform }}
      className={`absolute top-1/2 left-1/2 flex aspect-[3/4] w-(--w) flex-col justify-between overflow-hidden rounded-[calc(var(--w)*0.045)] border p-[calc(var(--w)*0.09)] text-[calc(var(--w)*0.075)] will-change-transform ${
        sheet
          ? "border-edge bg-bg text-ink shadow-[0_18px_36px_-22px_rgb(0_0_0/0.45)]"
          : "border-ink bg-ink text-bg"
      }`}
    >
      {sheet ? (
        <>
          <span className="font-display text-[1.45em] leading-[1.05] font-semibold">{sheet.title}</span>
          <span className="flex flex-col gap-[1em]">{sheet.art}</span>
        </>
      ) : (
        <>
          <span className="font-display text-[1.45em] leading-[1.05] font-semibold">Exam day</span>
          <span className="self-end font-display text-[2.6em] leading-none font-semibold tracking-tight text-gold">Ready.</span>
        </>
      )}
    </motion.div>
  );
}

function Line({ progress, from, to, children, className }: { progress: MotionValue<number>; from: number; to: number; children: React.ReactNode; className: string }) {
  const opacity = useTransform(progress, [from, from + 0.07, to - 0.05, to], [0, 1, 1, 0]);
  const y = useTransform(progress, [from, from + 0.07], [28, 0]);
  return (
    <motion.p style={{ opacity, y }} className={`pointer-events-none absolute font-display leading-[1.04] font-semibold tracking-[-0.02em] text-balance ${className}`}>
      {children}
    </motion.p>
  );
}

/** Loose papers gather into a pile, then lay themselves out as a path to exam day. */
export function Opening({ startHref }: { startHref: string }) {
  const track = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const [still, setStill] = useState(false);
  useEffect(() => setStill(reduced), [reduced]);
  const [tall, setTall] = useState(false);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const heroOpacity = useTransform(progress, [0.05, 0.16], [1, 0]);
  const heroY = useTransform(progress, [0.05, 0.16], [0, -40]);
  const heroVisibility = useTransform(heroOpacity, (o) => (o < 0.02 ? "hidden" : "visible"));

  const tiltX = useSpring(0, { stiffness: 60, damping: 18 });
  const tiltY = useSpring(0, { stiffness: 60, damping: 18 });

  useEffect(() => {
    const shape = matchMedia("(max-aspect-ratio: 4/5)");
    const update = () => setTall(shape.matches);
    update();
    shape.addEventListener("change", update);
    return () => shape.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (still || !matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      tiltY.set((e.clientX / innerWidth - 0.5) * 7);
      tiltX.set((0.5 - e.clientY / innerHeight) * 5);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [still, tiltX, tiltY]);

  const words = (
    <>
      <h1 className="text-[clamp(2.9rem,7vw,6.4rem)] leading-[0.96] tracking-[-0.035em]">
        Bring your notes. Leave ready.
      </h1>
      <p className="mx-auto mt-5 max-w-[36ch] text-[18px] text-ink-2 md:text-[21px]">
        A study tutor for SHS and technical students in Ghana. It learns how you learn, then takes you to your exams one topic at a time.
      </p>
      <LinkButton href={startHref} size="lg" className="mt-7">
        Start learning
      </LinkButton>
    </>
  );
  const scene = (
    <motion.div aria-hidden="true" style={{ rotateX: tiltX, rotateY: tiltY }} className="absolute inset-0 transform-3d">
      {Array.from({ length: COUNT }, (_, i) => (
        <Sheet key={i} index={i} progress={progress} tall={tall} still={still} />
      ))}
    </motion.div>
  );
  const size = "[--w:clamp(136px,min(19vw,32vh),270px)] max-md:[--w:min(41vw,23vh)]";

  if (still) {
    return (
      <section ref={track} className="px-5 pt-20 text-center">
        <div className="mx-auto max-w-4xl">{words}</div>
        <div className={`relative mt-10 h-[70vh] overflow-hidden perspective-[1400px] ${size}`}>{scene}</div>
      </section>
    );
  }
  return (
    <section ref={track} className="relative h-[420vh]">
      <div className={`sticky top-0 h-dvh overflow-hidden perspective-[1400px] ${size}`}>
        {scene}
        <motion.div
          style={{ opacity: heroOpacity, y: heroY, visibility: heroVisibility }}
          className="absolute inset-x-5 top-1/2 z-10 mx-auto max-w-4xl -translate-y-1/2 text-center"
        >
          {words}
        </motion.div>
        <Line progress={progress} from={0.36} to={0.66} className="inset-x-5 bottom-[11vh] text-center text-[clamp(2rem,4.6vw,4rem)]">
          It reads everything you bring
        </Line>
        <Line
          progress={progress}
          from={0.7}
          to={1.2}
          className="top-[15vh] left-5 max-w-[13ch] text-[clamp(2.2rem,5.4vw,4.8rem)] md:left-[max(2rem,calc(50vw-34rem))]"
        >
          and lays out what to learn, in order
        </Line>
      </div>
    </section>
  );
}
