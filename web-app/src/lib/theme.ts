"use client";

import { useSyncExternalStore } from "react";

export type Theme = "system" | "light" | "dark";
const KEY = "educlass:theme";
const listeners = new Set<() => void>();

const read = (): Theme => {
  const t = localStorage.getItem(KEY);
  return t === "light" || t === "dark" ? t : "system";
};

function apply() {
  const t = read();
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#000000" : "#ffffff");
}

export function setTheme(t: Theme) {
  if (t === "system") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, t);
  apply();
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", apply);
  listeners.add(fn);
  return () => {
    media.removeEventListener("change", apply);
    listeners.delete(fn);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, read, (): Theme => "system");
