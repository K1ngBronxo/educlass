"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./ui";

export type ExamKind = "wassce" | "bece" | "custom";
export type ExamMode = "objectives" | "theory" | "mixed" | "short_answer";
export type ExamDifficulty = "foundation" | "standard" | "challenge";

export type SanitizedExamQuestion =
  | {
      id: string;
      type: "mcq";
      prompt: string;
      options: string[];
      marks: number;
      topic?: string;
    }
  | {
      id: string;
      type: "short" | "theory";
      prompt: string;
      marks: number;
      topic?: string;
    };

export interface ActiveExamSession {
  sessionId: string;
  sealedToken?: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  startedAt: number;
  expiresAt: number;
  strikes: number;
  flagged: boolean;
  questions: SanitizedExamQuestion[];
}

export interface GradedMcqItem {
  id: string;
  type: "mcq";
  prompt: string;
  options: string[];
  chosen: number;
  answer: number;
  correct: boolean;
  marksEarned: number;
  maxMarks: number;
  explanation: string;
  topic?: string;
}

export interface GradedWrittenItem {
  id: string;
  type: "short" | "theory";
  prompt: string;
  response: string;
  marksEarned: number;
  maxMarks: number;
  strengths: string;
  corrections: string;
  modelAnswer: string;
  topic?: string;
}

export type GradedExamItem = GradedMcqItem | GradedWrittenItem;

export interface GradedExamResult {
  sessionId: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  totalMarksEarned: number;
  totalMaxMarks: number;
  scorePct: number;
  mcqEarned: number;
  mcqMax: number;
  writtenEarned: number;
  writtenMax: number;
  gradeEstimate?: string;
  overallSummary: string;
  weakTopics: string[];
  items: GradedExamItem[];
  strikes: number;
  flagged: boolean;
  verified: boolean;
  autoSubmitted: boolean;
  overtime: boolean;
  xpAwarded: number;
  startedAt: number;
  submittedAt: number;
}

export interface ExamHistoryItem {
  sessionId: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  strikes: number;
  flagged: boolean;
  autoSubmitted: boolean;
  scorePct: number | null;
  resultJson: string | null;
}

export interface UseExamGuardOptions {
  /** Only monitor while an exam/quiz is actively running. */
  active: boolean;
  /** Initial server-authoritative strike count (e.g. after page refresh). */
  initialStrikes?: number;
  /** Optional server callback to record each strike and receive authoritative count. */
  onStrike?: (reason: string) => Promise<{ strikes: number; autoSubmit?: boolean } | void> | void;
  /** Triggered immediately when strike 3 is reached. */
  onAutoSubmit: (strikes: number) => void;
}

const MAX_STRIKES = 3;
const DEBOUNCE_MS = 1500;
const PASTE_BLOCKED_TEXT = "Pasting is disabled during timed exams";

export function useExamGuard({ active, initialStrikes = 0, onStrike, onAutoSubmit }: UseExamGuardOptions) {
  const [strikes, setStrikes] = useState(initialStrikes);
  const [warning, setWarning] = useState<{ strike: number; reason: string } | null>(null);
  const [pasteNotice, setPasteNotice] = useState("");
  const [locked, setLocked] = useState(initialStrikes >= MAX_STRIKES);

  const strikesRef = useRef(initialStrikes);
  const lockedRef = useRef(initialStrikes >= MAX_STRIKES);
  const autoSubmittedRef = useRef(false);
  const lastStrikeAtRef = useRef(0);
  const pasteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onStrikeRef = useRef(onStrike);
  const onAutoSubmitRef = useRef(onAutoSubmit);

  useEffect(() => {
    onStrikeRef.current = onStrike;
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onStrike, onAutoSubmit]);

  useEffect(() => {
    strikesRef.current = initialStrikes;
    setStrikes(initialStrikes);
    const isFlagged = initialStrikes >= MAX_STRIKES;
    lockedRef.current = isFlagged;
    setLocked(isFlagged);
    if (!active) {
      autoSubmittedRef.current = false;
      setWarning(null);
      setPasteNotice("");
    }
  }, [initialStrikes, active]);

  const showPasteNotice = useCallback(() => {
    setPasteNotice(PASTE_BLOCKED_TEXT);
    if (pasteTimerRef.current) clearTimeout(pasteTimerRef.current);
    pasteTimerRef.current = setTimeout(() => setPasteNotice(""), 3200);
  }, []);

  const triggerAutoSubmit = useCallback((count: number) => {
    if (autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    lockedRef.current = true;
    setLocked(true);
    setWarning(null);
    onAutoSubmitRef.current(count);
  }, []);

  const registerStrike = useCallback(
    (reason: string) => {
      if (!active || lockedRef.current) return;
      const now = Date.now();
      if (now - lastStrikeAtRef.current < DEBOUNCE_MS) return;
      lastStrikeAtRef.current = now;

      const next = Math.min(MAX_STRIKES, strikesRef.current + 1);
      strikesRef.current = next;
      setStrikes(next);

      if (next >= MAX_STRIKES) {
        void Promise.resolve(onStrikeRef.current?.(reason)).finally(() => {
          triggerAutoSubmit(next);
        });
        return;
      }

      setWarning({ strike: next, reason });

      void Promise.resolve(onStrikeRef.current?.(reason))
        .then((res) => {
          if (!res) return;
          const authoritative = Math.max(strikesRef.current, res.strikes);
          strikesRef.current = authoritative;
          setStrikes(authoritative);
          if (res.autoSubmit || authoritative >= MAX_STRIKES) {
            triggerAutoSubmit(authoritative);
          } else {
            setWarning({ strike: authoritative, reason });
          }
        })
        .catch(() => {
          // Local strike count still enforces the guard if network blips.
        });
    },
    [active, triggerAutoSubmit],
  );

  useEffect(() => {
    if (!active) return;

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        registerStrike("You switched tabs or minimized the exam window.");
      }
    };

    const onBlur = () => {
      // Confirm focus actually left the document so internal clicks never false-fire.
      setTimeout(() => {
        if (!document.hasFocus() || document.visibilityState === "hidden") {
          registerStrike("You left the exam window.");
        }
      }, 80);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && key === "v") {
        e.preventDefault();
        showPasteNotice();
        return;
      }

      const isCopyCut = mod && (key === "c" || key === "x");
      const isDevTools =
        e.key === "F12" ||
        (mod && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        (mod && e.altKey && (key === "i" || key === "j" || key === "c")) ||
        (mod && key === "u");

      if (isCopyCut) {
        e.preventDefault();
        registerStrike("Copy shortcut is disabled during timed exams.");
        return;
      }

      if (isDevTools) {
        e.preventDefault();
        registerStrike("Developer tools shortcuts are disabled during timed exams.");
      }
    };

    const onDocumentPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      showPasteNotice();
    };

    const onDocumentDrop = (e: DragEvent) => {
      e.preventDefault();
      showPasteNotice();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("paste", onDocumentPaste, true);
    document.addEventListener("drop", onDocumentDrop, true);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("paste", onDocumentPaste, true);
      document.removeEventListener("drop", onDocumentDrop, true);
      if (pasteTimerRef.current) clearTimeout(pasteTimerRef.current);
    };
  }, [active, registerStrike, showPasteNotice]);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      if (!active) return;
      e.preventDefault();
      showPasteNotice();
    },
    [active, showPasteNotice],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      if (!active) return;
      e.preventDefault();
      showPasteNotice();
    },
    [active, showPasteNotice],
  );

  return {
    strikes,
    remainingStrikes: Math.max(0, MAX_STRIKES - strikes),
    flagged: strikes >= MAX_STRIKES,
    locked,
    warning,
    dismissWarning: () => setWarning(null),
    pasteNotice,
    inputGuardProps: {
      onPaste: handlePaste,
      onDrop: handleDrop,
    },
  };
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function ShieldIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <path d="M12 3l7 3v6c0 5-3.2 8.2-7 9-3.8-.8-7-4-7-9V6l7-3z" />
      <path d="M9.5 12.2l1.8 1.8 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExamGuardBanner({
  strikes,
  remainingSeconds,
  answeredLabel,
  pasteNotice,
}: {
  strikes: number;
  remainingSeconds?: number;
  answeredLabel?: string;
  pasteNotice?: string;
}) {
  const remaining = Math.max(0, MAX_STRIKES - strikes);
  const flagged = strikes >= MAX_STRIKES;
  const urgent = typeof remainingSeconds === "number" && remainingSeconds <= 60;
  const lowTime = typeof remainingSeconds === "number" && remainingSeconds <= 300 && !urgent;

  const badgeTone = flagged
    ? "border-no bg-no-wash text-no"
    : strikes > 0
      ? "border-gold bg-gold-wash text-ink"
      : "border-yes/40 bg-yes-wash text-yes";

  return (
    <div className="sticky top-14 z-20 grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeTone}`}>
            <ShieldIcon className="size-3.5 shrink-0" />
            {flagged
              ? "Flagged · 3/3 strikes"
              : strikes === 0
                ? "Verified · 3 strikes left"
                : `Warning · ${remaining} ${remaining === 1 ? "strike" : "strikes"} left`}
          </span>
          {answeredLabel && <span className="text-sm font-medium text-ink-2 tabular-nums">{answeredLabel}</span>}
        </div>
        {typeof remainingSeconds === "number" && (
          <span
            aria-label="Time remaining"
            className={`rounded-full px-3 py-1 font-display text-base font-semibold tabular-nums ${
              urgent
                ? "bg-no-wash text-no"
                : lowTime
                  ? "bg-gold-wash text-ink"
                  : "bg-wash text-ink"
            }`}
          >
            {formatCountdown(remainingSeconds)}
          </span>
        )}
      </div>

      {pasteNotice && (
        <div
          role="status"
          className="rounded-2xl border border-no/40 bg-no-wash px-4 py-2.5 text-sm font-semibold text-no"
        >
          {pasteNotice}
        </div>
      )}
    </div>
  );
}

export function ExamGuard({
  active,
  strikes,
  warning,
  onDismissWarning,
  pasteNotice,
  remainingSeconds,
  answeredLabel,
  children,
}: {
  active: boolean;
  strikes: number;
  warning: { strike: number; reason: string } | null;
  onDismissWarning: () => void;
  pasteNotice?: string;
  remainingSeconds?: number;
  answeredLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-4">
      {active && (
        <ExamGuardBanner
          strikes={strikes}
          remainingSeconds={remainingSeconds}
          answeredLabel={answeredLabel}
          pasteNotice={pasteNotice}
        />
      )}

      {active && warning && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="exam-guard-warning-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-no bg-bg p-6 text-ink shadow-lift">
            <div className="inline-flex items-center gap-2 rounded-full bg-no-wash px-3 py-1 text-xs font-bold uppercase tracking-wide text-no">
              Strike {warning.strike} of {MAX_STRIKES}
            </div>
            <h2 id="exam-guard-warning-title" className="mt-3 text-2xl text-ink">
              Anti-Cheat Warning — Strike {warning.strike} of {MAX_STRIKES}
            </h2>
            <p className="mt-2 text-[15px] text-ink-2">{warning.reason}</p>
            <p className="mt-3 rounded-2xl bg-no-wash px-4 py-3 text-sm font-semibold text-no">
              {warning.strike >= 2
                ? "Final warning: leaving this exam or triggering one more violation will immediately lock, auto-submit, and flag your attempt."
                : "Leaving this exam again will count toward auto-submission and flagging your attempt."}
            </p>
            <div className="mt-5 flex justify-end">
              <Button onClick={onDismissWarning}>Return to exam</Button>
            </div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
