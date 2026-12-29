"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Check,
  FileText,
  Flame,
  PenTool,
  Send,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { GlassButton, SubjectPill } from "@/components/glass-ui";
import { useEduClass } from "@/lib/educlass-store";

export default function WorkspaceOverviewPage() {
  const router = useRouter();
  const {
    currentUser,
    creditsRemaining,
    creditsTotal,
    streakDays,
    myDailyTasks,
    replaceDailyTasks,
    toggleDailyTask,
    myExamPlans,
    askEduClassAi,
    aiThinking,
  } = useEduClass();

  const [struggleText, setStruggleText] = useState("");
  const [planNotice, setPlanNotice] = useState("");

  if (!currentUser) return null;

  const completedCount = myDailyTasks.filter((t) => t.done).length;
  const topPlan = myExamPlans[0];
  const topPlanPct = topPlan ? Math.round((topPlan.completedSteps.length / 10) * 100) : 0;

  async function handleBuildMyDay(e: React.FormEvent) {
    e.preventDefault();
    const clean = struggleText.trim();
    if (!clean || aiThinking) return;
    setPlanNotice("");

    const raw = await askEduClassAi(clean, "daily_plan_json");
    if (!raw) return;

    try {
      const stripped = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(stripped) as Array<{
        title?: string;
        subjectId?: string;
        estimatedMinutes?: string;
        focusCue?: string;
      }>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        replaceDailyTasks(
          parsed.map((t) => ({
            title: String(t.title ?? clean),
            subjectId: String(t.subjectId ?? "emaths"),
            estimatedMinutes: String(t.estimatedMinutes ?? "15 min"),
            focusCue: String(t.focusCue ?? ""),
          })),
        );
        setStruggleText("");
        setPlanNotice("Your personal study plan is ready below.");
      }
    } catch {
      setPlanNotice("Could not build plan. Try describing the subject and topic clearly.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Compact Welcome Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-[#7D776F]">
            {currentUser.school} · {currentUser.formLevel} · {currentUser.programme}
          </p>
          <h1 className="font-display text-[28px] sm:text-[32px] font-medium leading-tight mt-0.5">
            Welcome, {currentUser.displayName}
          </h1>
        </div>
        <Link
          href="/app/studio"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] glass-lens-terracotta text-[#FDFCF9] text-[13px] font-medium"
        >
          <Sparkles className="w-4 h-4" />
          Open AI Studio
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* AI Study Manager Command Bar (Replaces all static demo data!) */}
      <section className="paper-card rounded-[20px] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1C1B19]">
              What are you struggling with today?
            </h2>
            <p className="text-[12.5px] text-[#57534E]">
              Tell EduClass AI in your own words and it will organize your study tasks, quizzes, and
              revision.
            </p>
          </div>
        </div>

        <form onSubmit={handleBuildMyDay} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={struggleText}
            onChange={(e) => setStruggleText(e.target.value)}
            placeholder="e.g. I can't do Elective Maths differentiation and turning points..."
            className="flex-1 px-4 py-2.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
          />
          <GlassButton
            variant="tinted"
            type="submit"
            disabled={aiThinking || !struggleText.trim()}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
            {aiThinking ? "Planning..." : "Plan my study"}
          </GlassButton>
        </form>

        {planNotice && <p className="text-[12px] text-[#2D5947] font-medium">{planNotice}</p>}
      </section>

      {/* Compact 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/app/exam-prep"
          className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col justify-between"
        >
          <span className="text-[11.5px] text-[#7D776F]">Exam mastery</span>
          <span className="font-mono-num text-[22px] font-medium text-[#2D5947] mt-1">
            {topPlan ? `${topPlanPct}%` : "0%"}
          </span>
        </Link>
        <Link
          href="/app/progress"
          className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col justify-between"
        >
          <span className="text-[11.5px] text-[#7D776F]">Study streak</span>
          <span className="font-mono-num text-[22px] font-medium text-[#B44722] mt-1 inline-flex items-center gap-1.5">
            <Flame className="w-5 h-5" />
            {streakDays}d
          </span>
        </Link>
        <Link
          href="/app/settings"
          className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col justify-between"
        >
          <span className="text-[11.5px] text-[#7D776F]">AI trial credits</span>
          <span className="font-mono-num text-[22px] font-medium mt-1">
            {creditsRemaining}
            <span className="text-[13px] text-[#7D776F]">/{creditsTotal}</span>
          </span>
        </Link>
        <Link
          href="/app/whiteboard"
          className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col justify-between"
        >
          <span className="text-[11.5px] text-[#7D776F]">Interactive board</span>
          <span className="text-[15px] font-medium mt-1.5 inline-flex items-center gap-1.5 text-[#1C1B19]">
            <PenTool className="w-4 h-4 text-[#334B69]" />
            Open board
          </span>
        </Link>
      </div>

      {/* AI-Generated Personal Study Plan (Zero Static Demo Items) */}
      <section className="paper-card rounded-[18px] p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1C1B19]">Your AI study plan</h2>
            <p className="text-[12px] text-[#7D776F]">
              {myDailyTasks.length > 0
                ? `${completedCount} of ${myDailyTasks.length} completed`
                : "Type what you are struggling with above to generate your tasks"}
            </p>
          </div>
          {myDailyTasks.length > 0 && (
            <button
              type="button"
              onClick={() => router.push("/app/quizzes")}
              className="text-[12px] font-medium text-[#B44722] hover:underline cursor-pointer"
            >
              Quiz me on this
            </button>
          )}
        </div>

        {myDailyTasks.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-[#7D776F]">
            No preset demo tasks here. Tell EduClass AI a topic you find difficult above and it will
            map out your exact next steps.
          </div>
        ) : (
          <div className="divide-y divide-[#1C1B19]/[0.07]">
            {myDailyTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleDailyTask(task.id)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                      task.done
                        ? "bg-[#2D5947] border-[#2D5947] text-white"
                        : "bg-[#FDFCF9] border-[#1C1B19]/[0.2] group-hover:border-[#1C1B19]/40"
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[13.5px] font-medium truncate ${
                        task.done ? "line-through text-[#7D776F]" : "text-[#1C1B19]"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-[11.5px] text-[#7D776F] truncate">
                      {task.estimatedMinutes} · {task.focusCue}
                    </p>
                  </div>
                </div>
                <SubjectPill subjectId={task.subjectId} />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Compact Directory Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/app/exam-prep", label: "Exam Prep", icon: Target, hint: "10-step mastery path" },
          { href: "/app/quizzes", label: "AI Quizzes", icon: Trophy, hint: "Custom topic drills" },
          { href: "/app/studio", label: "Scan & Tutor", icon: BookOpen, hint: "Photo solver & notes" },
          { href: "/app/pdfs", label: "PDF Library", icon: FileText, hint: "Upload & study PDFs" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="paper-card paper-card-interactive rounded-[14px] p-3.5 flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-[9px] bg-[#EEE9DF] text-[#1C1B19] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium truncate">{item.label}</p>
                <p className="text-[11px] text-[#7D776F] truncate">{item.hint}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
