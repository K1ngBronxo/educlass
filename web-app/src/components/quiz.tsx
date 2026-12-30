"use client";

import { motion } from "framer-motion";
import { Check, X } from "@/components/icons";
import { useEffect, useRef, useState } from "react";
import type { Question } from "@/lib/types";
import { GradualStudyText, StudyText } from "./study-text";
import { Button } from "./ui";

function RevealExplanation({ text, className = "" }: { text: string; className?: string }) {
  const [kick, setKick] = useState(true);
  useEffect(() => {
    setKick(false);
  }, []);
  return <GradualStudyText text={text} streaming={kick} startEmpty className={className} />;
}

/** One question at a time, with the explanation straight after each answer. */
export function Quiz<Q extends Question>({
  questions,
  onAnswer,
  onDone,
}: {
  questions: Q[];
  onAnswer?: (question: Q, chosen: number) => void;
  onDone: (answers: number[]) => void;
}) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const at = answers.length;
  const q = questions[at];

  useEffect(() => {
    if (at > 0) heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [at]);
  useEffect(() => {
    if (checked) feedback.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [checked]);

  if (!q) return null;
  const right = picked === q.answer;

  function next() {
    if (picked === null) return;
    if (!checked) {
      setChecked(true);
      onAnswer?.(q, picked);
      return;
    }
    const all = [...answers, picked];
    setPicked(null);
    setChecked(false);
    setAnswers(all);
    if (all.length === questions.length) onDone(all);
  }

  return (
    <motion.div
      key={at}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="pb-32 select-none"
    >
      <div ref={heading} tabIndex={-1} className="focus:outline-none">
        <p className="mb-3 text-[15px] text-ink-2">
          Question {at + 1} of {questions.length}
        </p>
        <StudyText text={q.prompt} className="text-[21px] leading-snug font-medium" />
      </div>

      <div className="mt-7 grid gap-2.5" role="group" aria-label="Answers">
        {q.options.map((option, i) => {
          const isAnswer = checked && i === q.answer;
          const isMiss = checked && i === picked && !right;
          const look = isAnswer
            ? "border-yes bg-yes-wash"
            : isMiss
              ? "border-no bg-no-wash"
              : picked === i
                ? "border-ink bg-wash"
                : "border-line hover:border-edge";
          return (
            <button
              key={i}
              type="button"
              aria-pressed={picked === i}
              disabled={checked}
              onClick={() => setPicked(i)}
              className={`press flex min-h-15 items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left text-[17px] ${look}`}
            >
              <span className="w-4 shrink-0 font-display font-semibold text-ink-2">{"ABCD"[i]}</span>
              <StudyText text={option} className="min-w-0 flex-1" />
              {isAnswer && <Check className="size-5 shrink-0 text-yes" aria-label="Correct answer" />}
              {isMiss && <X className="size-5 shrink-0 text-no" aria-label="Your answer" />}
            </button>
          );
        })}
      </div>

      <div ref={feedback} aria-live="polite" className="scroll-mb-32">
        {checked && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
            <p className={`font-display text-[21px] font-semibold ${right ? "text-yes" : "text-no"}`}>
              {right ? "Correct" : `Not quite. It is ${"ABCD"[q.answer]}.`}
            </p>
            {q.explanation && (
              <RevealExplanation key={`${at}-${q.explanation.length}`} text={q.explanation} className="mt-1.5 max-w-[62ch] text-[17px] text-ink-2" />
            )}
          </motion.div>
        )}
      </div>

      <div className="safe-bottom fixed inset-x-0 bottom-0 border-t border-line bg-bg pt-3">
        <div className="mx-auto max-w-2xl px-5">
          <Button size="lg" className="w-full" disabled={picked === null} onClick={next}>
            {!checked ? "Check" : at + 1 === questions.length ? "See how you did" : "Next question"}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
