"use client";
import { createContext, useContext, useRef, useState, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  CalculatorIcon,
  ChartLineIcon,
  AtomIcon,
  RulerIcon,
  PencilLineIcon,
  TreeStructureIcon,
  FilePdfIcon,
  SpeakerHighIcon,
  TimerIcon,
  WavesIcon,
  StarIcon,
  ToolboxIcon,
} from "@phosphor-icons/react";
import { ArrowLeft, X } from "../icons";
import { names, isTool, toolSurface, type Tool } from "@/lib/toolkit";
import styles from "./tools.module.css";

const icons = {
  calc: CalculatorIcon,
  graph: ChartLineIcon,
  lab: AtomIcon,
  units: RulerIcon,
  board: PencilLineIcon,
  map: TreeStructureIcon,
  pdf: FilePdfIcon,
  read: SpeakerHighIcon,
  timer: TimerIcon,
  sound: WavesIcon,
};
const Panel = dynamic(() => import("./panel"), { loading: () => <p>Opening…</p> });
const Open = createContext<(id?: Tool, seed?: string) => void>(() => {});
export function ToolsButton() {
  const open = useContext(Open);
  return (
    <button
      className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-wash px-3 text-sm font-medium"
      onClick={() => open()}
    >
      <ToolboxIcon weight="duotone" className="duo size-5" />
      Tools
    </button>
  );
}

export function StudyCard({ tool, seed = "" }: { tool: string; seed?: string }) {
  if (typeof tool !== "string" || !isTool(tool) || typeof seed !== "string") return null;
  return <Surface messages={toolSurface(tool, seed)} />;
}
export function Surface({ messages: [create, update] }: { messages: ReturnType<typeof toolSurface> }) {
  const open = useContext(Open);
  const { surfaceId, components } = update.updateComponents;
  if (surfaceId !== create.createSurface.surfaceId) return null;
  return components.map(({ id, component, tool, seed }) => {
    if (component !== "StudyCard" || !isTool(tool)) return null;
    const Icon = icons[tool];
    return (
      <button
        key={id}
        onClick={() => open(tool, seed)}
        className="press flex w-full items-center gap-3 rounded-2xl border border-line bg-gradient-to-br from-gold-wash to-wash p-4 text-left font-medium"
      >
        <Icon weight="duotone" className="duo size-7" />
        {names[tool]}
        <span className="ml-auto text-sm">Open ↗</span>
      </button>
    );
  });
}

const ids = Object.keys(names) as Tool[];
function saved(key: string): Tool[] {
  try {
    return JSON.parse(localStorage.getItem("educlass:" + key) || "[]").filter(isTool);
  } catch {
    return [];
  }
}
export function Toolkit({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<Tool>();
  const [mounted, setMounted] = useState<Partial<Record<Tool, string>>>({});
  const [stars, setStars] = useState<Tool[]>([]);
  const [recent, setRecent] = useState<Tool[]>([]);
  const [finished, finish] = useState(false);
  const [running, setRunning] = useState<Tool[]>([]);
  useEffect(() => {
    setStars(saved("stars"));
    setRecent(saved("recent"));
  }, []);
  function save(key: string, value: Tool[]) {
    try {
      localStorage.setItem("educlass:" + key, JSON.stringify(value));
    } catch {}
  }
  function open(id?: Tool, seed = "") {
    setActive(id);
    if (id === "timer") finish(false);
    if (id === "read" && seed && seed !== mounted.read) setRunning((old) => old.filter((t) => t !== "read"));
    if (id) {
      setMounted((prev) => ({ ...prev, [id]: seed || prev[id] || "" }));
      const next = [id, ...recent.filter((t) => t !== id)].slice(0, 3);
      setRecent(next);
      save("recent", next);
    }
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  const order = [...new Set([...stars, ...recent, ...ids])];
  return (
    <Open.Provider value={open}>
      {children}
      {finished && (
        <button
          className="fixed top-28 right-3 z-40 rounded-full bg-gold px-4 py-2 text-black"
          onClick={() => open("timer")}
        >
          Time’s up · View timer
        </button>
      )}
      {running.length > 0 && (
        <button
          className="fixed right-3 top-16 z-40 rounded-full bg-ink px-3 py-2 text-sm text-bg shadow-lg"
          onClick={() => open(running.length === 1 ? running[0] : undefined)}
        >
          ● {running.map((t) => names[t]).join(" · ")}
        </button>
      )}
      <dialog
        aria-labelledby="tools-title"
        ref={dialog}
        className={styles.sheet}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            {active && (
              <button aria-label="All tools" onClick={() => open()}>
                <ArrowLeft className="size-6" />
              </button>
            )}
            <h2 id="tools-title" className="flex-1 text-2xl">
              {active ? names[active] : "Study tools"}
            </h2>
            <button aria-label="Close tools" onClick={() => dialog.current?.close()}>
              <X className="size-6" />
            </button>
          </div>
          {!active && (
            <div className="grid grid-cols-2 gap-3">
              {order.map((id) => {
                const Icon = icons[id],
                  fav = stars.includes(id);
                return (
                  <div key={id} className={styles.tile}>
                    <button className="grid w-full gap-2 p-3 text-left font-medium" onClick={() => open(id)}>
                      <Icon weight="duotone" className="duo size-8" />
                      {names[id]}
                      <small className="text-xs text-ink-2">
                        {fav ? "Favourite" : recent.includes(id) ? "Recent" : descriptions[id]}
                      </small>
                    </button>
                    <button
                      className="absolute right-0 top-0 grid size-11 place-items-center"
                      aria-label={"Favourite " + names[id]}
                      aria-pressed={fav}
                      onClick={() => {
                        const next = fav ? stars.filter((t) => t !== id) : [id, ...stars];
                        setStars(next);
                        save("stars", next);
                      }}
                    >
                      <StarIcon weight={fav ? "fill" : "regular"} className={fav ? "text-gold" : "text-ink-3"} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {ids
            .filter((id) => id in mounted)
            .map((id) => (
              <div hidden={active !== id} key={id} className={styles.panel}>
                <Panel
                  tool={id}
                  seed={mounted[id] || ""}
                  onFinish={() => finish(true)}
                  onRun={(on) => {
                    if (id === "timer") finish(false);
                    setRunning((old) => (on ? [...new Set([...old, id])] : old.filter((t) => t !== id)));
                  }}
                />
              </div>
            ))}
        </div>
      </dialog>
    </Open.Provider>
  );
}
const descriptions: Record<Tool, string> = {
  calc: "Scientific · rad",
  graph: "Explore curves",
  lab: "Try a simulation",
  units: "Convert measures",
  board: "Sketch solutions",
  map: "Organise ideas",
  pdf: "Merge & extract",
  read: "Listen to notes",
  timer: "Study & break",
  sound: "Focus sounds",
};
