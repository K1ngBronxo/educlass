"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeSwitch } from "./theme-switch";

const KEY = "educlass:colours";
const THEMES = [
  { id: "classic", name: "Classic", line: "Black, white and gold", page: "#ffffff", bar: "#000000", soft: "#e9e9e9", dot: "#f6b42c" },
  { id: "academy", name: "Academy", line: "School blue", page: "#ffffff", bar: "#173D70", soft: "#d4e5fb", dot: "#F5B942" },
  { id: "grove", name: "Grove", line: "Leaf green", page: "#ffffff", bar: "#12483F", soft: "#c7e8db", dot: "#F3B965" },
];
/** Classic is what everyone starts with. The others are only ever someone's own choice. */
export function Themes() {
  const [chosen, choose] = useState("classic");
  useEffect(() => choose(localStorage.getItem(KEY) || "classic"), []);
  return (
    <section>
      <h2 className="text-[26px]">Themes</h2>
      <p className="mt-1 text-ink-2">Choose how EduClass looks on this device.</p>
      <div className="my-5 grid grid-cols-3 gap-2" role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === chosen}
            className={`press grid content-start rounded-3xl border p-2 pb-3 text-left ${t.id === chosen ? "border-ink ring-1 ring-ink" : "border-line hover:bg-wash"}`}
            onClick={() => {
              document.documentElement.dataset.palette = t.id;
              localStorage.setItem(KEY, t.id);
              choose(t.id);
            }}
          >
            <span aria-hidden="true" className="grid gap-1.5 rounded-2xl border border-line p-3" style={{ background: t.page }}>
              <span className="h-2 w-2/3 rounded-full" style={{ background: t.bar }} />
              <span className="h-2 rounded-full" style={{ background: t.soft }} />
              <span className="mt-1 flex items-center justify-between">
                <span className="h-4 w-1/2 rounded-full" style={{ background: t.bar }} />
                <span className="size-3 rounded-full" style={{ background: t.dot }} />
              </span>
            </span>
            <span className="mt-2.5 block px-1 font-display text-[18px] font-semibold">{t.name}</span>
            <span className="block px-1 text-[14px] leading-snug text-ink-2">{t.line}</span>
          </button>
        ))}
      </div>
      <ThemeSwitch />
    </section>
  );
}

/** A chosen theme is for the app itself. The front pages are always black, white and gold. */
export function PaletteKeeper() {
  const inside = usePathname().startsWith("/app");
  useEffect(() => {
    document.documentElement.dataset.palette = (inside && localStorage.getItem(KEY)) || "classic";
  }, [inside]);
  return null;
}
