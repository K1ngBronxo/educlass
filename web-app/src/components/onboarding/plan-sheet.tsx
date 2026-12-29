"use client";

import { motion } from "framer-motion";
import { STYLES, TIMES } from "@/lib/about";
import { daysToExam } from "@/lib/path";
import { subjectById } from "@/lib/subjects";
import type { Profile } from "@/lib/types";
import { ageText } from "./age-dial";

/** What the plan says so far, in the order it is asked. */
export function planLines(p: Profile, reached: (step: string) => boolean): { label: string; value: string }[] {
  const days = daysToExam(p);
  const teacher = p.role === "teacher";
  const names = p.subjects.map((s) => subjectById(s).name);
  const lines = [
    { label: "Name", value: p.name },
    ...(teacher ? [] : [{ label: "Age", value: p.age ? ageText(p.age) : "" }]),
    { label: "School", value: p.school },
    ...(teacher ? [] : [{ label: "Class", value: [p.form, p.programme].filter(Boolean).join(", ") }]),
    { label: "Subjects", value: names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ") },
    ...(teacher
      ? []
      : [
          { label: "Exam", value: days === null ? "" : days === 0 ? "Today" : `In ${days} ${days === 1 ? "day" : "days"}` },
          { label: "Aiming for", value: p.goal },
          { label: "Each day", value: reached("pace") ? `${p.minutesPerDay} minutes` : "" },
          { label: "Best time", value: reached("style") ? (TIMES.find((t) => t.id === p.studyTime)?.label ?? "") : "" },
        ]),
    { label: "Tutor", value: reached("look") ? (STYLES.find((s) => s.id === p.style)?.name ?? "") : "" },
  ];
  return lines;
}

/** The student's plan, written one line at a time as they answer. */
export function PlanSheet({ lines, title = "Study plan", children }: { lines: { label: string; value: string }[]; title?: string; children?: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <span aria-hidden="true" className="absolute inset-0 translate-x-2 rotate-[3.5deg] rounded-[10px] border border-line bg-wash" />
      <span aria-hidden="true" className="absolute inset-0 -translate-x-1 rotate-[-2deg] rounded-[10px] border border-line bg-bg" />
      <section aria-label={title} className="relative rounded-[10px] border border-line bg-bg px-6 pt-7 pb-6 shadow-lift">
        <h2 className="text-[24px]">{title}</h2>
        <dl className="mt-4">
          {lines.map((l) => (
            <div key={l.label} className="flex min-h-10 items-baseline gap-4 border-b border-line pt-2 pb-1.5">
              <dt className="w-[86px] shrink-0 text-[15px] text-ink-3">{l.label}</dt>
              <dd className="min-w-0 flex-1 text-[16px] leading-snug font-semibold">
                {l.value && (
                  <motion.span
                    key={l.value}
                    className="block"
                    initial={{ clipPath: "inset(0 100% 0 0)" }}
                    animate={{ clipPath: "inset(0 0% 0 0)" }}
                    transition={{ duration: 0.55, ease: [0.5, 0, 0.2, 1] }}
                  >
                    {l.value}
                  </motion.span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        {children}
      </section>
    </div>
  );
}
