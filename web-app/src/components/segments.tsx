"use client";

import { motion } from "framer-motion";
import { useId } from "react";

/** A few views of one page. The black pill slides to the one in use. */
export function Segments<T extends string>({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { id: T; name: string }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={`flex w-full max-w-md gap-1 rounded-full bg-wash p-1 ${className}`}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`relative min-h-11 flex-1 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 ${on ? "text-bg" : "text-ink-2 hover:text-ink"}`}
          >
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
            <span className="relative">{o.name}</span>
          </button>
        );
      })}
    </div>
  );
}
