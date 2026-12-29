"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, ExternalLink, Play, Sparkles } from "lucide-react";
import { APPLE_EASE, GlassButton, LiveBadge, SubjectPill } from "@/components/glass-ui";
import {
  CURATED_PDFS,
  DAILY_TOPICS,
  EDU_NEWS_GH,
  LIVE_CLASSES,
  youtubeThumb,
  youtubeUrl,
} from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

interface HomeViewProps {
  onNavigate: (tab: string, subTab?: string) => void;
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const { currentUser, currentPrefs, togglePrefItem, assignedClasses, mySources } = useEduClass();
  if (!currentUser) return null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const completedCount = currentPrefs.completedDailyTopicIds.length;
  const totalSources = CURATED_PDFS.length + mySources.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-7 pb-8"
    >
      {/* Seamless Editorial Hero Banner matched to sampled #F6F2E9 canvas */}
      <div className="relative rounded-[22px] overflow-hidden border border-[#1C1B19]/[0.08] bg-[#F6F2E9] min-h-[228px] flex items-center">
        <div
          className="hidden sm:block absolute right-0 top-0 bottom-0 w-[52%] pointer-events-none"
          style={{
            maskImage: "linear-gradient(to right, transparent 0%, black 28%, black 100%)",
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 28%, black 100%)",
          }}
        >
          <img
            src="/images/hero_desk.jpg"
            alt=""
            className="w-full h-full object-cover object-right"
          />
        </div>

        <div className="relative z-10 p-6 sm:p-7 max-w-lg">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[12px] font-medium text-[#B44722]">{greeting}</span>
            <span className="text-[#7D776F]">·</span>
            <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-[6px] bg-[#EEE9DF] text-[#57534E]">
              UID: {currentUser.uid}
            </span>
          </div>
          <h1 className="font-display text-[32px] sm:text-[36px] font-medium leading-[1.08] text-[#1C1B19]">
            Welcome, {currentUser.displayName}
          </h1>
          <p className="mt-2 text-[14px] text-[#57534E]">
            {LIVE_CLASSES.length} YouTube sessions live · {assignedClasses.length} group assigned
            class{assignedClasses.length === 1 ? "" : "es"} · {currentUser.school} ({currentUser.formLevel})
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <GlassButton variant="tinted" size="sm" onClick={() => onNavigate("ai")}>
              <Sparkles className="w-3.5 h-3.5" />
              Open AI Notebook
            </GlassButton>
            <GlassButton variant="clear" size="sm" onClick={() => onNavigate("library", "quizzes")}>
              Live quiz room
            </GlassButton>
          </div>
        </div>
      </div>

      {/* 4 Bespoke Gouache Desk Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: "tutorials", label: "Short tutorials", sub: "YouTube clips", tab: "classes", subTab: "tutorials" },
          { icon: "notebook", label: "PDF packs", sub: `${totalSources} available`, tab: "library", subTab: "pdfs" },
          { icon: "groups", label: "Find friends", sub: "Real classmates", tab: "community", subTab: "friends" },
          { icon: "news", label: "Edu News GH", sub: "GES & WAEC", tab: "community", subTab: "news" },
        ].map((tile) => (
          <motion.button
            key={tile.label}
            whileTap={{ scale: 0.975 }}
            onClick={() => onNavigate(tile.tab, tile.subTab)}
            className="paper-card paper-card-interactive rounded-[16px] p-4 flex flex-col items-center text-center cursor-pointer"
          >
            <img src={`/icons/${tile.icon}.png`} alt="" className="w-10 h-10 object-contain mb-2.5" />
            <span className="text-[13.5px] font-medium text-[#1C1B19]">{tile.label}</span>
            <span className="text-[11.5px] text-[#7D776F] mt-0.5">{tile.sub}</span>
          </motion.button>
        ))}
      </div>

      {/* Topics to Learn Today (Per-UID Checklist) */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-[21px] font-medium">Topics to learn today</h2>
          <span className="font-mono-num text-[12px] text-[#B44722]">
            {completedCount}/{DAILY_TOPICS.length} done
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DAILY_TOPICS.map((topic) => {
            const done = currentPrefs.completedDailyTopicIds.includes(topic.id);
            return (
              <div
                key={topic.id}
                className={`rounded-[16px] p-4 border transition-colors ${
                  done
                    ? "bg-[#E7EFEA] border-[#B7CFC4]"
                    : "paper-card"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <SubjectPill subjectId={topic.subjectId} compact />
                  <button
                    onClick={() => togglePrefItem("completedDailyTopicIds", topic.id)}
                    aria-label="Mark topic complete"
                    className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer border transition-colors ${
                      done
                        ? "bg-[#2D5947] border-[#2D5947] text-white"
                        : "border-[#1C1B19]/20 hover:border-[#2D5947]"
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <h3 className="text-[14.5px] font-medium text-[#1C1B19] leading-snug">
                  {topic.title}
                </h3>
                <p className="text-[12.5px] text-[#57534E] mt-1 line-clamp-2">{topic.focusCue}</p>
                <div className="mt-3.5 flex items-center justify-between text-[12px]">
                  <span className="font-mono-num text-[#7D776F]">{topic.estimatedMinutes}</span>
                  <a
                    href={youtubeUrl(topic.youtubeVideoId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#B44722] font-medium hover:underline"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Watch
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Asymmetric Split: Live YouTube Sessions + Live Quiz Glass Spotlight */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-[21px] font-medium">Live classes now</h2>
            <button
              onClick={() => onNavigate("classes", "live")}
              className="text-[13px] font-medium text-[#B44722] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>
          <div className="space-y-3">
            {LIVE_CLASSES.slice(0, 3).map((session) => (
              <a
                key={session.id}
                href={youtubeUrl(session.youtubeVideoId)}
                target="_blank"
                rel="noreferrer"
                className="paper-card paper-card-interactive rounded-[16px] p-3 flex items-center gap-3.5 group"
              >
                <div className="relative w-24 h-[68px] rounded-[10px] overflow-hidden shrink-0 bg-[#EEE9DF]">
                  <img
                    src={youtubeThumb(session.youtubeVideoId)}
                    alt={session.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#1C1B19]/25 flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full glass-lens flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-[#B44722] fill-[#B44722]" />
                    </span>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <LiveBadge />
                    <SubjectPill subjectId={session.subjectId} compact />
                    <span className="ml-auto font-mono-num text-[11px] text-[#7D776F]">
                      {session.durationLabel}
                    </span>
                  </div>
                  <p className="text-[14px] font-medium text-[#1C1B19] truncate group-hover:text-[#B44722] transition-colors">
                    {session.title}
                  </p>
                  <p className="text-[12px] text-[#57534E] truncate">{session.channelName}</p>
                </div>
                <ExternalLink className="w-4 h-4 text-[#7D776F] shrink-0 hidden sm:block" />
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div
            onClick={() => onNavigate("library", "quizzes")}
            className="glass-panel rounded-[20px] p-5 cursor-pointer hover:bg-white/85 transition-colors flex items-center gap-4"
          >
            <div className="flex-1">
              <LiveBadge label="Live leaderboard" />
              <h3 className="font-display text-[20px] font-medium mt-2">
                WASSCE Core Maths sprint
              </h3>
              <p className="text-[13px] text-[#57534E] mt-1">
                Timed Circle Theorems & Mensuration drill ranked by real student UIDs.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#B44722]">
                Join quiz room
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <img src="/images/quiz_spot.png" alt="" className="w-24 h-24 object-contain shrink-0" />
          </div>

          <div className="paper-card rounded-[20px] p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-[18px] font-medium">Edu News GH</h3>
              <button
                onClick={() => onNavigate("community", "news")}
                className="text-[12.5px] font-medium text-[#B44722] hover:underline cursor-pointer"
              >
                All bulletins
              </button>
            </div>
            <div className="space-y-3">
              {EDU_NEWS_GH.slice(0, 2).map((item) => (
                <div
                  key={item.id}
                  onClick={() => onNavigate("community", "news")}
                  className="cursor-pointer group"
                >
                  <div className="flex items-center gap-2 text-[11px] mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-[6px] font-medium ${
                        item.isUrgent
                          ? "bg-[#F7E5E2] text-[#B33629]"
                          : "bg-[#EEE9DF] text-[#57534E]"
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className="font-mono-num text-[#7D776F]">{item.publishedAgo}</span>
                  </div>
                  <p className="text-[13.5px] font-medium text-[#1C1B19] group-hover:text-[#B44722] transition-colors line-clamp-2">
                    {item.headline}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
