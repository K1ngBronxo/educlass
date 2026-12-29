"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CalendarClock,
  FileText,
  Flame,
  GraduationCap,
  Grid2x2,
  Home,
  Newspaper,
  PenTool,
  Settings,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { APPLE_EASE, APPLE_SPRING } from "@/components/glass-ui";
import { useEduClass } from "@/lib/educlass-store";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}

const SIDEBAR_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Learn",
    items: [
      { href: "/app", label: "Overview", icon: Home },
      { href: "/app/exam-prep", label: "Exam Prep", icon: Target },
      { href: "/app/studio", label: "AI Studio", icon: BookOpen, accent: true },
      { href: "/app/whiteboard", label: "Whiteboard", icon: PenTool },
    ],
  },
  {
    title: "Classes & Practice",
    items: [
      { href: "/app/classes", label: "Live Classes", icon: GraduationCap },
      { href: "/app/schedule", label: "Assigned", icon: CalendarClock },
      { href: "/app/pdfs", label: "PDF Library", icon: FileText },
      { href: "/app/quizzes", label: "Live Quizzes", icon: Trophy },
      { href: "/app/progress", label: "Play & Progress", icon: Flame },
    ],
  },
  {
    title: "Community",
    items: [
      { href: "/app/groups", label: "Study Groups", icon: Users },
      { href: "/app/friends", label: "Find Friends", icon: UserPlus },
      { href: "/app/news", label: "Edu News", icon: Newspaper },
    ],
  },
];

const MOBILE_DOCK_ITEMS: NavItem[] = [
  { href: "/app", label: "Home", icon: Home },
  { href: "/app/exam-prep", label: "Exam Prep", icon: Target },
  { href: "/app/studio", label: "Studio", icon: BookOpen, accent: true },
  { href: "/app/whiteboard", label: "Board", icon: PenTool },
];

const MORE_SHEET_ITEMS: NavItem[] = [
  { href: "/app/classes", label: "Live Classes", icon: GraduationCap },
  { href: "/app/schedule", label: "Assigned Classes", icon: CalendarClock },
  { href: "/app/pdfs", label: "PDF Library", icon: FileText },
  { href: "/app/quizzes", label: "Live Quizzes", icon: Trophy },
  { href: "/app/progress", label: "Play & Progress", icon: Flame },
  { href: "/app/groups", label: "Study Groups", icon: Users },
  { href: "/app/friends", label: "Find Friends", icon: UserPlus },
  { href: "/app/news", label: "Edu News", icon: Newspaper },
  { href: "/app/settings", label: "Settings & Credits", icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  "/app": "Overview",
  "/app/exam-prep": "Exam Prep",
  "/app/studio": "AI Studio",
  "/app/whiteboard": "Whiteboard",
  "/app/classes": "Live Classes",
  "/app/schedule": "Assigned Classes",
  "/app/pdfs": "PDF Library",
  "/app/quizzes": "Live Quizzes",
  "/app/progress": "Play & Progress",
  "/app/groups": "Study Groups",
  "/app/friends": "Find Friends",
  "/app/news": "Edu News",
  "/app/settings": "Settings",
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, ready, creditsRemaining, creditsTotal, streakDays } = useEduClass();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!currentUser) {
      router.replace("/auth");
      return;
    }
    if (!currentUser.onboarded) {
      router.replace("/onboarding");
    }
  }, [ready, currentUser, router]);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  if (!ready || !currentUser || !currentUser.onboarded) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-[13.5px] text-[#57534E]">
          <img src="/images/app_icon.png" alt="EDUCLASS" className="w-6 h-6 rounded-[7px]" />
          <span>Opening workspace...</span>
        </div>
      </div>
    );
  }

  const initials =
    currentUser.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "ST";

  const isMoreRoute = MORE_SHEET_ITEMS.some((item) => pathname === item.href);
  const currentTitle = ROUTE_TITLES[pathname] ?? "EDUCLASS";

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1C1B19] flex">
      {/* Compact Desktop Sidebar (236px) */}
      <aside className="hidden lg:flex w-[236px] shrink-0 flex-col justify-between border-r border-[#1C1B19]/[0.08] bg-[#FDFCF9]/80 backdrop-blur-xl px-3.5 py-4 sticky top-0 h-screen">
        <div className="overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between px-2.5 py-1.5 mb-4">
            <Link href="/app" className="flex items-center gap-2.5">
              <img
                src="/images/app_icon.png"
                alt="EDUCLASS"
                className="w-7 h-7 rounded-[9px] object-cover"
              />
              <span className="text-[13.5px] font-semibold tracking-[0.14em] text-[#1C1B19]">
                EDUCLASS
              </span>
            </Link>
            <Link
              href="/app/progress"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-[#F4E6DF] text-[#B44722] font-mono-num text-[11px] font-medium"
              title="Study streak"
            >
              <Flame className="w-3 h-3" />
              {streakDays}d
            </Link>
          </div>

          <nav className="space-y-4">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-2.5 mb-1 text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#7D776F]">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-[10px] text-[13px] font-medium transition-colors ${
                          active
                            ? item.accent
                              ? "text-[#FDFCF9]"
                              : "text-[#1C1B19]"
                            : item.accent
                              ? "text-[#B44722] hover:bg-[#F4E6DF]/60"
                              : "text-[#57534E] hover:text-[#1C1B19] hover:bg-[#1C1B19]/[0.04]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="desktop-nav-lens"
                            transition={APPLE_SPRING}
                            className={`absolute inset-0 rounded-[10px] ${
                              item.accent
                                ? "glass-lens-terracotta"
                                : "bg-[#EEE9DF] border border-[#1C1B19]/[0.08]"
                            }`}
                          />
                        )}
                        <Icon className="w-[16px] h-[16px] relative z-10 shrink-0" />
                        <span className="relative z-10 truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Credits + Settings Link */}
        <div className="pt-3 border-t border-[#1C1B19]/[0.07] space-y-2">
          <Link
            href="/app/settings"
            className="flex items-center justify-between px-2.5 py-1.5 rounded-[10px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] hover:border-[#1C1B19]/[0.16] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#2D5947]">
              <Sparkles className="w-3.5 h-3.5" />
              Trial credits
            </span>
            <span className="font-mono-num text-[11.5px] font-medium text-[#1C1B19]">
              {creditsRemaining}/{creditsTotal}
            </span>
          </Link>

          <Link
            href="/app/settings"
            className={`w-full p-2 rounded-[12px] border flex items-center gap-2.5 text-left transition-colors ${
              pathname === "/app/settings"
                ? "bg-[#EEE9DF] border-[#1C1B19]/[0.14]"
                : "bg-[#FDFCF9] border-[#1C1B19]/[0.08] hover:border-[#1C1B19]/[0.18]"
            }`}
          >
            {currentUser.picture ? (
              <img
                src={currentUser.picture}
                alt={currentUser.displayName}
                className="w-8 h-8 rounded-[9px] object-cover shrink-0"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-[9px] flex items-center justify-center text-[#FDFCF9] text-[12px] font-medium shrink-0"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium truncate">{currentUser.displayName}</p>
              <p className="text-[11px] text-[#7D776F] truncate">{currentUser.school}</p>
            </div>
            <Settings className="w-4 h-4 text-[#7D776F] shrink-0" />
          </Link>
        </div>
      </aside>

      {/* Main Fluid Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#F6F2E9]/88 backdrop-blur-xl border-b border-[#1C1B19]/[0.06] px-4 h-13 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/images/app_icon.png" alt="EDUCLASS" className="w-6 h-6 rounded-[7px]" />
            <span className="text-[14px] font-medium text-[#1C1B19] truncate">{currentTitle}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/app/progress"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-[#F4E6DF] text-[#B44722] font-mono-num text-[11px] font-medium"
            >
              <Flame className="w-3 h-3" />
              {streakDays}d
            </Link>
            <Link
              href="/app/settings"
              className="px-2 py-1 rounded-[8px] bg-[#E7EFEA] text-[#2D5947] font-mono-num text-[11px] font-medium"
            >
              {creditsRemaining} cr
            </Link>
            <Link
              href="/app/settings"
              aria-label="Settings and profile"
              className="w-8 h-8 rounded-[9px] flex items-center justify-center text-[#FDFCF9] text-[11.5px] font-medium overflow-hidden"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={currentUser.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Floating Apple Liquid Glass Mobile Dock */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3.5 pb-3 pt-4 bg-gradient-to-t from-[#F6F2E9] via-[#F6F2E9]/90 to-transparent">
        <nav className="pointer-events-auto max-w-md mx-auto glass-dock rounded-[24px] p-1.5 grid grid-cols-5 gap-0.5">
          {MOBILE_DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center py-2 rounded-[18px] select-none transition-colors ${
                  active
                    ? item.accent
                      ? "text-[#FDFCF9]"
                      : "text-[#1C1B19]"
                    : item.accent
                      ? "text-[#B44722]"
                      : "text-[#7D776F]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-glass-lens"
                    transition={APPLE_SPRING}
                    className={`absolute inset-0 rounded-[18px] ${
                      item.accent ? "glass-lens-terracotta" : "glass-lens"
                    }`}
                  />
                )}
                <Icon className="w-[18px] h-[18px] relative z-10" />
                <span className="text-[10px] font-medium mt-0.5 relative z-10">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`relative flex flex-col items-center justify-center py-2 rounded-[18px] select-none cursor-pointer transition-colors ${
              moreOpen || isMoreRoute ? "text-[#1C1B19]" : "text-[#7D776F]"
            }`}
          >
            {(moreOpen || isMoreRoute) && (
              <motion.span
                layoutId="mobile-glass-lens"
                transition={APPLE_SPRING}
                className="absolute inset-0 rounded-[18px] glass-lens"
              />
            )}
            <Grid2x2 className="w-[18px] h-[18px] relative z-10" />
            <span className="text-[10px] font-medium mt-0.5 relative z-10">More</span>
          </button>
        </nav>
      </div>

      {/* Mobile "More Pages" Liquid Glass Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex items-end justify-center p-3">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 bg-[#1C1B19]/30 backdrop-blur-[4px]"
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.22, ease: APPLE_EASE }}
              className="relative z-10 w-full max-w-md glass-dock rounded-[24px] p-4 mb-16"
            >
              <div className="flex items-center justify-between px-1 mb-3">
                <span className="text-[13px] font-semibold text-[#1C1B19]">All workspace pages</span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="p-1.5 rounded-[9px] text-[#57534E] hover:bg-[#1C1B19]/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MORE_SHEET_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 p-2.5 rounded-[13px] border text-[12.5px] font-medium transition-colors ${
                        active
                          ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                          : "bg-[#FDFCF9]/90 text-[#1C1B19] border-[#1C1B19]/[0.08]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
