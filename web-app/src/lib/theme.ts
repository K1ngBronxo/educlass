"use client";

import { useSyncExternalStore } from "react";

export type Theme = "system" | "light" | "dark";
const KEY = "educlass:theme";
const DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

const read = (): Theme => {
  const t = localStorage.getItem(KEY);
  return t === "light" || t === "dark" ? t : "system";
};
const deviceDark = () => matchMedia(DARK).matches;
export const shownDark = () => document.documentElement.dataset.theme === "dark";

/** Changes every colour in one go, without each button fading at its own speed. */
export function flip(dark: boolean) {
  const root = document.documentElement;
  if (shownDark() === dark) return;
  root.dataset.flip = "";
  root.dataset.theme = dark ? "dark" : "light";
  void document.body.offsetHeight;
  delete root.dataset.flip;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#000000" : "#ffffff");
}

/** Shows the saved choice. */
export function paintTheme() {
  const t = read();
  flip(t === "dark" || (t === "system" && deviceDark()));
}

/** Remembers a choice. The switch paints it once its button has come to rest. */
export function saveTheme(t: Theme) {
  if (t === "system") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, t);
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  const media = matchMedia(DARK);
  media.addEventListener("change", fn);
  listeners.add(fn);
  return () => {
    media.removeEventListener("change", fn);
    listeners.delete(fn);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, read, (): Theme => "system");
export const useDeviceDark = () => useSyncExternalStore(subscribe, deviceDark, () => false);
