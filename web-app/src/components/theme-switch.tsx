"use client";

import { Monitor, Moon, Sun } from "@/components/icons";
import { setTheme, Theme, useTheme } from "@/lib/theme";

const OPTIONS: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "Match device", icon: Monitor },
];

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const theme = useTheme();
  return (
    <div role="group" aria-label="Appearance" className="inline-flex rounded-full bg-wash p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={theme === id}
          aria-label={label}
          title={label}
          onClick={() => setTheme(id)}
          className={`press inline-flex items-center gap-2 rounded-full text-[15px] font-medium ${
            compact ? "size-9 justify-center" : "min-h-11 px-4"
          } ${theme === id ? "bg-ink text-bg" : "text-ink-2 hover:text-ink"}`}
        >
          <Icon className="size-4" />
          {!compact && <span className={id === "system" ? "max-sm:sr-only" : ""}>{label}</span>}
        </button>
      ))}
    </div>
  );
}
