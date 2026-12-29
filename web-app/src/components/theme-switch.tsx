"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import { Monitor, Moon, Sun } from "@/components/icons";
import { circleAt, reveal, Reveal } from "@/lib/reveal";
import { tap, tick } from "@/lib/sound";
import { paintTheme, saveTheme, shownDark, Theme, useDeviceDark, useTheme } from "@/lib/theme";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * The movement both switches share. The button follows the finger, and the page changes by as much as the button has moved.
 * `stops` says which places are dark, and `centre` where each one is, in pixels from the left of the track.
 */
function useSlide(stops: boolean[], index: number, choose: (i: number) => void, centre: (i: number, width: number) => number) {
  const plain = useReducedMotion() ?? false;
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(index);
  const end = stops.length - 1;
  const now = useRef({ stops, choose, centre, plain });
  now.current = { stops, choose, centre, plain };

  const shade = (v: number) => {
    const s = now.current.stops;
    const at = clamp(v, 0, end);
    const i = Math.min(Math.floor(at), end - 1);
    return +s[i] + (+s[i + 1] - +s[i]) * (at - i);
  };
  const dark = useTransform(x, shade);

  const run = useRef({ busy: false, was: false, turn: 0, notch: 0, tapped: 0, page: null as Reveal | null, stop: () => {} });
  const drag = useRef<{ x: number; from: number; moved: boolean; trail: { x: number; t: number }[] } | null>(null);

  const begin = () => {
    const r = run.current;
    r.turn++;
    r.stop();
    if (r.busy) return;
    r.busy = true;
    r.was = shownDark();
  };
  const follow = (v: number) => {
    const r = run.current;
    const el = track.current;
    if (!r.busy || !el) return;
    const amount = Math.abs(shade(v) - +r.was);
    if (!r.page) {
      if (amount < 0.004) return;
      r.page = reveal(el, !r.was, now.current.plain);
    }
    const box = el.getBoundingClientRect();
    const at = now.current.centre(clamp(v, 0, end), box.width);
    const size = r.page.seek(amount, box.left + at, box.top + box.height / 2);
    // The switch sits above the page, so the same circle is drawn on it as well.
    for (const shade of el.querySelectorAll<HTMLElement>(".shade")) {
      const arriving = (shade.dataset.theme === "dark") !== r.was;
      shade.style.zIndex = arriving ? "1" : "0";
      shade.style.clipPath = arriving ? circleAt(size, at, box.height / 2) : "none";
    }
  };
  const finish = () => {
    const r = run.current;
    r.busy = false;
    paintTheme();
    r.page?.end();
    r.page = null;
    track.current?.querySelectorAll<HTMLElement>(".shade").forEach((shade) => shade.removeAttribute("style"));
  };

  /** Rolls to a place and keeps it. */
  const go = async (i: number, keep = () => now.current.choose(i), velocity = 0) => {
    begin();
    const r = run.current;
    const turn = r.turn;
    keep();
    if (now.current.plain) {
      x.jump(i);
      return finish();
    }
    // The first picture of the page takes a moment. Waiting for it means the button never skips ahead.
    if (!r.page && Math.abs(+now.current.stops[i] - +r.was) > 0 && track.current) r.page = reveal(track.current, !r.was, false);
    follow(x.get());
    await r.page?.ready;
    if (turn !== r.turn) return;
    const roll = animate(x, i, { type: "spring", stiffness: 190, damping: 27, restDelta: 0.001, restSpeed: 0.01, velocity, onComplete: () => turn === r.turn && finish() });
    r.stop = () => roll.stop();
  };

  useEffect(
    () =>
      x.on("change", (v) => {
        const r = run.current;
        const n = Math.round(v * 10);
        if (r.busy && n !== r.notch) tick(n % 10 === 0);
        r.notch = n;
        follow(v);
      }),
    // Everything it reads is kept in refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [x],
  );
  // The choice can also change without the button being touched.
  useEffect(() => {
    if (run.current.busy) return;
    x.jump(index);
    paintTheme();
  }, [x, index, stops.join()]);
  useEffect(() => {
    const r = run.current;
    return () => {
      r.turn++;
      r.stop();
      if (!r.busy) return;
      r.busy = false;
      paintTheme();
      r.page?.end();
      r.page = null;
    };
  }, []);

  const place = (px: number) => {
    const w = track.current?.offsetWidth ?? 1;
    const c = now.current.centre;
    return (px - c(0, w)) / (c(1, w) - c(0, w));
  };
  const release = (e: React.PointerEvent, onTap?: (at: number) => void) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    run.current.tapped = e.timeStamp;
    if (!d.moved) {
      if (onTap) onTap(place(e.clientX - e.currentTarget.getBoundingClientRect().left));
      else if (run.current.busy) void go(clamp(Math.round(x.get()), 0, end));
      return;
    }
    const first = d.trail[0];
    const speed = ((place(e.clientX) - place(first.x)) * 1000) / Math.max(16, e.timeStamp - first.t);
    const to = clamp(Math.round(x.get() + clamp(speed * 0.12, -0.6, 0.6)), 0, end);
    void go(to, undefined, clamp(speed, -8, 8));
  };

  const grab = (e: Pick<PointerEvent, "button" | "pointerId" | "clientX" | "timeStamp">) => {
    if (e.button || drag.current) return;
    track.current?.setPointerCapture(e.pointerId);
    // Catching the button while it rolls picks it up from where it is.
    if (run.current.busy) begin();
    drag.current = { x: e.clientX, from: x.get(), moved: false, trail: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const grabRef = useRef(grab);
  grabRef.current = grab;
  // While the page is changing, the browser sends every touch to the page itself. The ones over the switch still belong to it.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = track.current;
      if (!el || !run.current.page || el.contains(e.target as Node)) return;
      const b = el.getBoundingClientRect();
      if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) grabRef.current(e);
    };
    addEventListener("pointerdown", onDown);
    return () => removeEventListener("pointerdown", onDown);
  }, []);

  /** Goes on the track itself. */
  const hand = (onTap: (at: number) => void) => ({
    onPointerDown: grab,
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved) {
        if (Math.abs(e.clientX - d.x) < 4) return;
        d.moved = true;
        d.x = e.clientX;
        begin();
      }
      d.trail = [...d.trail.slice(-5), { x: e.clientX, t: e.timeStamp }];
      const raw = d.from + place(e.clientX) - place(d.x);
      const inside = clamp(raw, 0, end);
      x.set(inside + clamp((raw - inside) * 0.12, -0.05, 0.05));
    },
    onPointerUp: (e: React.PointerEvent) => release(e, onTap),
    onPointerCancel: (e: React.PointerEvent) => release(e),
  });
  /** A click that did not come from the finger we just handled: a keyboard or a screen reader. */
  const fresh = (e: React.MouseEvent) => e.timeStamp - run.current.tapped > 500;

  return { track, x, dark, go, hand, fresh };
}

/** The switch is always drawn in both modes. Which one shows is set in globals.css, or by the circle while it moves. */
function Shades({ children }: { children: React.ReactNode }) {
  return (["light", "dark"] as const).map((mode) => (
    <span key={mode} aria-hidden="true" data-theme={mode} className="shade absolute inset-0 text-ink">
      {children}
    </span>
  ));
}

const TALL = 132;
const heroCentre = (i: number, width: number) => TALL / 2 + i * (width - TALL);
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

/** A sun you roll across the track. On the way it is eclipsed into a moon, and night spreads over the page with it. */
export function SunSwitch() {
  const theme = useTheme();
  const device = useDeviceDark();
  const isDark = theme === "system" ? device : theme === "dark";
  const { track, x, dark, go, hand, fresh } = useSlide([false, true], +isDark, (i) => saveTheme(i ? "dark" : "light"), heroCentre);
  const left = useTransform(x, (v) => `${v * 100}%`);
  const turn = useTransform(x, (v) => `rotate(${(v - 1) * 160})`);
  const rays = useTransform(dark, (d) => `scale(${1 - Math.min(1, d * 1.5)})`);
  const bite = useTransform(dark, (d) => 34 - 24 * d);
  const biteUp = useTransform(dark, (d) => -34 + 25 * d);

  return (
    <>
      <div ref={track} {...hand(() => void go(isDark ? 0 : 1))} className="relative mx-auto mt-4 h-33 w-full max-w-[290px] cursor-grab touch-pan-y overflow-hidden rounded-full select-none active:cursor-grabbing">
        <Shades>
          <span className="absolute inset-0 rounded-full bg-wash ring-1 ring-edge ring-inset" />
          <span className="absolute inset-y-0 right-33 left-0">
            <motion.span style={{ x: left }} className="absolute inset-0">
              <span className="absolute top-2.5 left-2.5 size-28 rounded-full bg-ink" />
            </motion.span>
          </span>
        </Shades>
        <span aria-hidden="true" className="absolute inset-y-0 right-33 left-0 z-1">
          <motion.span style={{ x: left }} className="absolute inset-0">
            <svg viewBox="-66 -66 132 132" className="absolute top-0 left-0 size-33">
              <motion.g transform={turn}>
                <mask id="eclipse" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120">
                  <rect x="-60" y="-60" width="120" height="120" fill="#fff" />
                  <motion.circle cx={bite} cy={biteUp} r="17" fill="#000" />
                </mask>
                <motion.g transform={rays} stroke="var(--gold)" strokeWidth="4.5" strokeLinecap="round">
                  {RAYS.map((a) => (
                    <line key={a} y1="-27" y2="-35" transform={`rotate(${a})`} />
                  ))}
                </motion.g>
                <circle r="19" fill="var(--gold)" mask="url(#eclipse)" />
              </motion.g>
            </svg>
          </motion.span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Dark mode"
          onClick={(e) => fresh(e) && void go(isDark ? 0 : 1)}
          className="absolute inset-0 z-1 cursor-[inherit] rounded-full -outline-offset-4"
        />
      </div>
      {/* The word belongs to the page, so the edge of the night passes over it. */}
      <p className="mt-6 text-center font-display text-[30px] font-semibold" aria-hidden="true">
        <span className="by-day">Light</span>
        <span className="by-night">Dark</span>
      </p>
      <label className="mx-auto mt-6 flex min-h-14 w-full max-w-sm cursor-pointer items-center justify-between gap-4 rounded-2xl bg-wash px-5 text-[17px] font-medium">
        Match my device
        <input
          type="checkbox"
          checked={theme === "system"}
          onChange={(e) => {
            tap();
            if (e.target.checked) void go(+device, () => saveTheme("system"));
            else saveTheme(isDark ? "dark" : "light");
          }}
          className="size-6 accent-(--ink)"
        />
      </label>
    </>
  );
}

const OPTIONS: { id: Theme; name: string; label: string; icon: typeof Sun }[] = [
  { id: "light", name: "Light", label: "Light", icon: Sun },
  { id: "dark", name: "Dark", label: "Dark", icon: Moon },
  { id: "system", name: "Match device", label: "Device", icon: Monitor },
];
const PAD = 4;
const barCentre = (i: number, width: number) => PAD + ((width - PAD * 2) / OPTIONS.length) * (i + 0.5);

export function ThemeSwitch() {
  const theme = useTheme();
  const device = useDeviceDark();
  const { track, x, go, hand, fresh } = useSlide([false, true, device], OPTIONS.findIndex((o) => o.id === theme), (i) => saveTheme(OPTIONS[i].id), barCentre);
  // Only the part of the labels under the button is drawn in the opposite colour, so words change as it passes.
  const window = useTransform(x, (v) => `inset(${PAD}px calc(${PAD}px + (100% - ${PAD * 2}px) * ${(2 - v) / 3}) ${PAD}px calc(${PAD}px + (100% - ${PAD * 2}px) * ${v / 3}) round 999px)`);
  const labels = (
    <span className="absolute inset-0 grid grid-cols-3 p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => (
        <span key={id} className="flex items-center justify-center gap-1.5 text-[15px] font-medium">
          <Icon className="size-4.5" />
          {label}
        </span>
      ))}
    </span>
  );
  return (
    <div
      ref={track}
      role="group"
      aria-label="Appearance"
      {...hand((at) => void go(clamp(Math.round(at), 0, 2)))}
      className="relative h-13 w-full max-w-[340px] cursor-grab touch-pan-y overflow-hidden rounded-full select-none active:cursor-grabbing"
    >
      <Shades>
        <span className="absolute inset-0 rounded-full bg-wash" />
        {labels}
        <motion.span style={{ clipPath: window }} className="absolute inset-0 bg-ink text-bg">
          {labels}
        </motion.span>
      </Shades>
      <span className="absolute inset-0 z-1 grid grid-cols-3 p-1">
        {OPTIONS.map(({ id, name }, i) => (
          <button key={id} type="button" aria-pressed={theme === id} aria-label={name} onClick={(e) => fresh(e) && void go(i)} className="cursor-[inherit] rounded-full -outline-offset-2" />
        ))}
      </span>
    </div>
  );
}
