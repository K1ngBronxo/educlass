"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";

type Look = "solid" | "soft" | "plain";
const LOOKS: Record<Look, string> = {
  solid: "study-action bg-ink text-bg hover:opacity-85",
  soft: "bg-wash text-ink hover:bg-press",
  plain: "text-ink-2 hover:text-ink hover:bg-wash",
};
const SIZES = { md: "min-h-11 px-5 text-[15px]", lg: "min-h-14 px-7 text-[17px]" };

const looks = (look: Look, size: keyof typeof SIZES, extra = "") =>
  `press inline-flex items-center justify-center gap-2 rounded-full font-semibold select-none disabled:opacity-35 ${LOOKS[look]} ${SIZES[size]} ${extra}`;

export function Button({
  look = "solid",
  size = "md",
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { look?: Look; size?: keyof typeof SIZES }) {
  return <button type={type} className={looks(look, size, className)} {...props} />;
}

export function LinkButton({
  look = "solid",
  size = "md",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { look?: Look; size?: keyof typeof SIZES }) {
  return <Link className={looks(look, size, className)} {...props} />;
}

export function IconButton({ label, className = "", ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`press grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-wash disabled:opacity-35 ${className}`}
      {...props}
    />
  );
}

/** Three sheets of paper, stacked: the letter E. */
export function Mark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g fill="currentColor">
        <rect x="4" y="5" width="24" height="6" rx="2" />
        <rect x="4" y="21" width="24" height="6" rx="2" />
      </g>
      <rect x="4" y="13" width="17" height="6" rx="2" fill="var(--gold)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-[21px] font-semibold tracking-[-0.02em]">
      <Mark className="size-6" />
      EduClass
    </span>
  );
}

const FIELD =
  "w-full rounded-2xl border border-edge bg-bg px-4 text-[17px] text-ink placeholder:text-ink-3 focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-ink";

export function Field({ label, hideLabel, ...props }: React.ComponentProps<"input"> & { label: string; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-[15px] font-medium"}>
        {label}
      </label>
      <input id={id} className={`${FIELD} h-13`} {...props} />
    </div>
  );
}

export function TextArea({ label, hideLabel, ...props }: React.ComponentProps<"textarea"> & { label: string; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-[15px] font-medium"}>
        {label}
      </label>
      <textarea id={id} rows={4} className={`${FIELD} resize-none py-3.5 leading-normal`} {...props} />
    </div>
  );
}

export function SelectField({ label, children, ...props }: React.ComponentProps<"select"> & { label: string }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
        {label}
      </label>
      <select id={id} className={`${FIELD} h-13`} {...props}>
        {children}
      </select>
    </div>
  );
}

/** A choice the student can switch on. Selected is solid ink, never a tint. */
export function Choice({ on, className = "", ...props }: React.ComponentProps<"button"> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`press min-h-12 rounded-2xl border px-4 py-2.5 text-[16px] font-medium ${
        on ? "border-ink bg-ink text-bg" : "border-edge bg-bg text-ink hover:bg-wash"
      } ${className}`}
      {...props}
    />
  );
}

export function Thinking({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-3 text-[15px] text-ink-2" role="status">
      <span className="thinking flex gap-1" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {label}
    </span>
  );
}

export function Problem({ text, onRetry, className = "" }: { text: string; onRetry?: () => void; className?: string }) {
  const rateLimited = /resets tomorrow|rate limit|daily.*limit|quota/i.test(text);
  if (rateLimited) {
    const daily = /reached today's/i.test(text);
    return (
      <div
        role="alert"
        className={`grid gap-3 rounded-2xl border border-line bg-gold-wash px-4 py-3.5 text-ink ${className}`}
      >
        <div>
          <p className="font-display text-[17px] font-semibold">
            {daily ? "Daily AI limit reached — resets tomorrow" : "AI tutor rate limit reached"}
          </p>
          <p className="mt-1 text-[15px] text-ink-2">{text}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] font-semibold">
          <Link href="/app/practice" className="underline underline-offset-4">
            Practice offline
          </Link>
          <Link href="/app/library" className="underline underline-offset-4">
            Open your library
          </Link>
          {onRetry && (
            <button type="button" onClick={onRetry} className="press ml-auto min-h-10 underline underline-offset-4">
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div role="alert" className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-wash px-4 py-3 ${className}`}>
      <p className="min-w-0 flex-1 basis-52 text-[15px]">{text}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="press min-h-11 font-semibold underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  );
}

export function Meter({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-1.5 overflow-hidden rounded-full bg-press ${className}`}
    >
      <div
        className="h-full origin-left rounded-full bg-gold transition-transform duration-500 ease-out"
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  );
}

/** Bottom sheet on phones, centred dialog on larger screens. The browser handles focus and Escape. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // A sheet opened from inside this one also reports its closing here.
      onClose={(e) => e.target === ref.current && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      className="mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-line bg-bg p-0 text-ink backdrop:bg-black/55 sm:my-auto sm:rounded-[28px]"
    >
      {open && (
        <div className="safe-bottom p-6 sm:p-8">
          <h2 id={titleId} className="mb-5 text-[26px]">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
