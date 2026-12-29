"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { subjectById } from "@/data/curriculum";

export const APPLE_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.78,
};

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "tinted" | "clear" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function GlassButton({
  variant = "clear",
  size = "md",
  className = "",
  children,
  disabled,
  ...rest
}: GlassButtonProps) {
  const sizes = {
    sm: "px-3.5 py-2 text-[13px] rounded-[10px]",
    md: "px-4.5 py-2.5 text-[14px] rounded-[12px]",
    lg: "px-6 py-3 text-[15px] rounded-[14px]",
  };

  const styles = {
    tinted:
      "glass-lens-terracotta text-[#FDFCF9] font-medium hover:brightness-[1.04] active:brightness-95",
    clear:
      "glass-panel text-[#1C1B19] font-medium hover:bg-white/90",
    ghost:
      "bg-transparent text-[#57534E] hover:text-[#1C1B19] hover:bg-[#1C1B19]/[0.05] font-medium",
  };

  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.968 }}
      transition={APPLE_SPRING}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 select-none cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${sizes[size]} ${styles[variant]} ${className}`}
      {...(rest as React.ComponentProps<typeof motion.button>)}
    >
      {children}
    </motion.button>
  );
}

interface LiquidGlassTabsProps {
  items: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (id: string) => void;
  layoutId: string;
  className?: string;
}

export function LiquidGlassTabs({
  items,
  value,
  onChange,
  layoutId,
  className = "",
}: LiquidGlassTabsProps) {
  return (
    <div
      className={`inline-flex p-1 rounded-[14px] bg-[#EEE9DF] border border-[#1C1B19]/[0.08] ${className}`}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative flex-1 px-4 py-2 text-[13px] font-medium rounded-[10px] cursor-pointer select-none transition-colors ${
              active ? "text-[#1C1B19]" : "text-[#57534E] hover:text-[#1C1B19]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={APPLE_SPRING}
                className="absolute inset-0 rounded-[10px] glass-lens"
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
              {item.label}
              {typeof item.count === "number" && (
                <span className="font-mono-num text-[11px] text-[#7D776F]">
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SubjectPill({
  subjectId,
  compact = false,
}: {
  subjectId: string;
  compact?: boolean;
}) {
  const s = subjectById(subjectId);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[8px] font-medium shrink-0 whitespace-nowrap ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[12px]"
      }`}
      style={{ backgroundColor: s.softTint, color: s.accent }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: s.accent }}
      />
      {s.label}
    </span>
  );
}

export function LiveBadge({ label = "Live" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[8px] bg-[#F7E5E2] text-[#B33629] text-[11px] font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-[#B33629] animate-pulse" />
      {label}
    </span>
  );
}

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-lg",
}: GlassModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1C1B19]/35 backdrop-blur-[6px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={APPLE_SPRING}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-t-[24px] sm:rounded-[22px] glass-dock p-6`}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-[21px] font-medium text-[#1C1B19] leading-tight">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[13px] text-[#57534E] mt-1">{subtitle}</p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-[10px] text-[#57534E] hover:text-[#1C1B19] hover:bg-[#1C1B19]/[0.06] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
