"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Check,
  FileText,
  Flame,
  GraduationCap,
  Newspaper,
  PenTool,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { SubjectPill } from "@/components/glass-ui";
import { DAILY_TOPICS, EDU_NEWS_GH, LIVE_CLASSES } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

export default function WorkspaceOverviewPage() {
  const {
    currentUser,
    currentPrefs,
    creditsRemaining,
    creditsTotal,
    streakDays,
    togglePrefItem,
    myExamPlans,
  } = useEduClass();

  if (!currentUser) return null;

  const completedCount = currentPrefs.completedDailyTopicIds.length;
  const nextClass = LIVE_CLASSES[0];
  const latestNews = EDU_NEWS_GH[0];
  const topPlan = myExamPlans[0];
  const topPlanPct = topPlan ? Math.round((topPlan.completedSteps.length / 10) * 100) : 0;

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
        <div className="flex items-center gap-2">
          <Link
            href="/app/exam-prep"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.12] hover:border-[#1C1B19]/25 text-[#1C1B19] text-[13px] font-medium transition-colors"
          >
            <Target className="w-4 h-4 text-[#2D5947]" />
            Exam Prep
          </Link>
          <Link
            href="/app/studio"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] glass-lens-terracotta text-[#FDFCF9] text-[13px] font-medium"
          >
            <Sparkles className="w-4 h-4" />
            AI Studio
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Compact 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/app/exam-prep"
          className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col justify-between"
        >
          <span className="text-[11.5px] text-[#7D776F]">Exam mastery</span>
          <span className="font-mono-num text-[22px] font-medium text-[#2D5947] mt-1">
            {topPlan ? `${topPlanPct}%` : "Start"}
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

      {/* 2-Column Compact Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 paper-card rounded-[18px] p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1C1B19]">Topics to learn today</h2>
              <p className="text-[12px] text-[#7D776F]">
                {completedCount} of {DAILY_TOPICS.length} completed
              </p>
            </div>
            <Link
              href="/app/pdfs"
              className="text-[12px] font-medium text-[#B44722] hover:underline"
            >
              Browse PDFs
            </Link>
          </div>

          <div className="divide-y divide-[#1C1B19]/[0.07]">
            {DAILY_TOPICS.map((topic) => {
              const done = currentPrefs.completedDailyTopicIds.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => togglePrefItem("completedDailyTopicIds", topic.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? "bg-[#2D5947] border-[#2D5947] text-white"
                          : "bg-[#FDFCF9] border-[#1C1B19]/[0.2] group-hover:border-[#1C1B19]/40"
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[13.5px] font-medium truncate ${
                          done ? "line-through text-[#7D776F]" : "text-[#1C1B19]"
                        }`}
                      >
                        {topic.title}
                      </p>
                      <p className="text-[11.5px] text-[#7D776F]">{topic.estimatedMinutes}</p>
                    </div>
                  </div>
                  <SubjectPill subjectId={topic.subjectId} />
                </button>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-5 space-y-4">
          <Link
            href="/app/exam-prep"
            className="block paper-card paper-card-interactive rounded-[18px] p-4"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#2D5947]">
                <Target className="w-3.5 h-3.5" />
                10-Step Exam Prep Path
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#7D776F]" />
            </div>
            <p className="text-[14px] font-medium text-[#1C1B19]">
              {topPlan ? topPlan.title : "Build a study plan around your exam date"}
            </p>
            <p className="text-[12px] text-[#57534E] mt-0.5">
              Guided lessons, topic podcasts, oral & written mock exams.
            </p>
          </Link>

          <Link
            href="/app/classes"
            className="block paper-card paper-card-interactive rounded-[18px] p-4"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#334B69]">
                <GraduationCap className="w-3.5 h-3.5" />
                Up next in Live Classes
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#7D776F]" />
            </div>
            <p className="text-[14px] font-medium text-[#1C1B19]">{nextClass.title}</p>
            <p className="text-[12px] text-[#57534E] mt-0.5">
              {nextClass.teacherName} · {nextClass.durationLabel}
            </p>
          </Link>

          <Link
            href="/app/news"
            className="block paper-card paper-card-interactive rounded-[18px] p-4"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#633D58]">
                <Newspaper className="w-3.5 h-3.5" />
                Edu News Bulletin
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#7D776F]" />
            </div>
            <p className="text-[13.5px] font-medium text-[#1C1B19] line-clamp-2">
              {latestNews.headline}
            </p>
          </Link>
        </div>
      </div>

      {/* Compact Directory Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/app/studio", label: "Scan & Tutor", icon: BookOpen, hint: "Photo solver & notes" },
          { href: "/app/quizzes", label: "Live Quizzes", icon: Trophy, hint: "Timed leaderboards" },
          { href: "/app/schedule", label: "Assigned", icon: CalendarClock, hint: "Group class dates" },
          { href: "/app/pdfs", label: "PDF Packs", icon: FileText, hint: "Downloadable guides" },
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
