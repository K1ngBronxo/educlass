"use client";

import { useSyncExternalStore } from "react";

/** Small mechanical sounds, made in the browser so there is nothing to download. */
const KEY = "educlass:sound";
const listeners = new Set<() => void>();
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let last = 0;

const isOn = () => localStorage.getItem(KEY) !== "off";

export function setSound(on: boolean) {
  if (on) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, "off");
  for (const fn of listeners) fn();
}

export const useSound = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    isOn,
    () => true,
  );

function open(): AudioContext | null {
  if (!isOn()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

function click(freq: number, loud: number, length: number) {
  const c = open();
  if (!c || !noise) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  const band = c.createBiquadFilter();
  const gain = c.createGain();
  src.buffer = noise;
  band.type = "bandpass";
  band.frequency.value = freq;
  band.Q.value = 3.2;
  gain.gain.setValueAtTime(loud, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(band).connect(gain).connect(c.destination);
  src.start(t);
  src.stop(t + length);
}

function tone(freq: number, loud: number, length: number, wait = 0) {
  const c = open();
  if (!c) return;
  const t = c.currentTime + wait;
  const o = c.createOscillator();
  const gain = c.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(loud, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(gain).connect(c.destination);
  o.start(t);
  o.stop(t + length);
}

const buzz = (ms: number) => {
  if (isOn()) navigator.vibrate?.(ms);
};

/** One notch of a dial. `strong` marks a whole step. */
export function tick(strong = false) {
  const now = performance.now();
  if (now - last < (strong ? 12 : 22)) return;
  last = now;
  click(strong ? 2300 : 3600, strong ? 0.5 : 0.16, strong ? 0.026 : 0.014);
  if (strong) {
    tone(190, 0.07, 0.04);
    buzz(6);
  }
}

/** A choice landing. */
export const tap = () => click(1500, 0.28, 0.022);

/** The plan being committed to: two notes, a fifth apart. */
export function settle() {
  tone(392, 0.09, 0.5);
  tone(587, 0.08, 0.75, 0.09);
  buzz(18);
}
