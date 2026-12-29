"use client";

import styles from "./theme-switch.module.css";
import { Monitor, Moon, Sun } from "@/components/icons";
import { setTheme, Theme, useTheme } from "@/lib/theme";

const OPTIONS: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "Match device", icon: Monitor },
];

export function GlassModeSwitch({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const Active = dark ? Moon : Sun;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={onToggle}
      className={`${styles.track} ${styles.hero} mx-auto mt-4`}
    >
      <Sun weight="regular" className="size-8 justify-self-center" />
      <Moon weight="regular" className="size-8 justify-self-center" />
      <span className={styles.tile}>
        <Active className="size-12" key={String(dark)} />
      </span>
    </button>
  );
}

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const theme = useTheme();
  return (
    <div role="group" aria-label="Appearance" className={`${styles.track} ${compact ? "w-36" : "w-full max-w-[390px]"}`}>
      <span
        aria-hidden="true"
        className={styles.tile}
        style={{ transform: `translateX(${OPTIONS.findIndex(({ id }) => id === theme) * 100}%)` }}
      />
      {OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={theme === id}
          aria-label={label}
          title={label}
          onClick={() => setTheme(id)}
          className="relative flex min-h-11 items-center justify-center gap-1 rounded-full text-sm font-medium text-ink-2 hover:text-ink aria-pressed:text-ink"
        >
          <Icon weight={theme === id ? "duotone" : "regular"} className="size-5" />
          {!compact && <span>{id === "system" ? "Device" : label}</span>}
        </button>
      ))}
    </div>
  );
}
