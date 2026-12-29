"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  GraduationCap,
  Home,
  Library,
  MessageSquare,
  SlidersHorizontal,
} from "lucide-react";
import { APPLE_SPRING } from "@/components/glass-ui";
import { AiStudioView } from "@/components/views/ai-studio-view";
import { ClassesView } from "@/components/views/classes-view";
import { CommunityView } from "@/components/views/community-view";
import { HomeView } from "@/components/views/home-view";
import { LibraryView } from "@/components/views/library-view";
import { SettingsModal } from "@/components/views/settings-modal";
import { useEduClass } from "@/lib/educlass-store";

type TabId = "home" | "classes" | "ai" | "library" | "community";

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "classes", label: "Classes", icon: GraduationCap },
  { id: "ai", label: "AI Studio", icon: BookOpen },
  { id: "library", label: "Library", icon: Library },
  { id: "community", label: "Community", icon: MessageSquare },
];

export default function AuthenticatedWorkspacePage() {
  const router = useRouter();
  const { currentUser, ready, currentPrefs, togglePrefItem, askEduClassAi } = useEduClass();

  const [tab, setTab] = useState<TabId>("home");
  const [subTabHint, setSubTabHint] = useState<string | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  if (!ready || !currentUser || !currentUser.onboarded) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] flex items-center justify-center text-[13.5px] text-[#57534E]">
        Loading your EDUCLASS workspace...
      </div>
    );
  }

  function handleNavigate(nextTab: string, sub?: string) {
    setTab(nextTab as TabId);
    setSubTabHint(sub);
  }

  function handleOpenInAi(pdfId: string, prompt: string) {
    if (!currentPrefs.activeCuratedPdfIds.includes(pdfId)) {
      togglePrefItem("activeCuratedPdfIds", pdfId);
    }
    setTab("ai");
    void askEduClassAi(prompt, "chat");
  }

  const initials = currentUser.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "ST";

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1C1B19] flex">
      {/* Quiet Desktop Sidebar (heydamir/unslop proportions: 256px) */}
      <aside className="hidden lg:flex w-[256px] shrink-0 flex-col justify-between border-r border-[#1C1B19]/[0.08] bg-[#FDFCF9]/75 backdrop-blur-xl p-4 sticky top-0 h-screen">
        <div>
          <div className="flex items-center gap-2.5 px-2.5 py-2 mb-6">
            <img
              src="/images/app_icon.png"
              alt="EDUCLASS"
              className="w-8 h-8 rounded-[10px] object-cover"
            />
            <div>
              <span className="block text-[13.5px] font-semibold tracking-[0.14em]">EDUCLASS</span>
              <span className="block font-mono-num text-[10px] text-[#7D776F]">
                SHS Beta · Gemini Helium
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const isAi = item.id === "ai";
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSubTabHint(undefined);
                  }}
                  className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-[13.5px] font-medium cursor-pointer transition-colors ${
                    active
                      ? isAi
                        ? "text-[#FDFCF9]"
                        : "text-[#1C1B19]"
                      : isAi
                        ? "text-[#B44722] hover:bg-[#F4E6DF]/60"
                        : "text-[#57534E] hover:text-[#1C1B19] hover:bg-[#1C1B19]/[0.04]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-lens"
                      transition={APPLE_SPRING}
                      className={`absolute inset-0 rounded-[12px] ${
                        isAi ? "glass-lens-terracotta" : "bg-[#EEE9DF] border border-[#1C1B19]/[0.08]"
                      }`}
                    />
                  )}
                  <Icon className="w-[18px] h-[18px] relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Logged-in Student Profile Footer */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="w-full p-2.5 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] hover:border-[#1C1B19]/20 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
        >
          <div
            className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#FDFCF9] text-[12.5px] font-medium shrink-0"
            style={{ backgroundColor: currentUser.avatarColor }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium truncate">{currentUser.displayName}</p>
            <p className="font-mono-num text-[10.5px] text-[#7D776F] truncate">
              {currentUser.uid}
            </p>
          </div>
          <SlidersHorizontal className="w-4 h-4 text-[#7D776F] shrink-0" />
        </button>
      </aside>

      {/* Main Fluid Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Identity Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#F6F2E9]/85 backdrop-blur-xl border-b border-[#1C1B19]/[0.06] px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold tracking-[0.14em]">EDUCLASS</span>
            <span className="px-2 py-0.5 rounded-[7px] bg-[#FDFCF9] border border-[#1C1B19]/[0.08] text-[11px] text-[#57534E] truncate max-w-[175px]">
              {currentUser.school} · {currentUser.formLevel}
            </span>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="Open profile and settings"
            className="p-2 rounded-[10px] glass-panel cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#1C1B19]" />
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-10">
          <AnimatePresence mode="wait">
            <div key={`${tab}-${subTabHint ?? ""}`}>
              {tab === "home" && <HomeView onNavigate={handleNavigate} />}
              {tab === "classes" && (
                <ClassesView initialSubTab={subTabHint ?? "live"} onOpenInAi={handleOpenInAi} />
              )}
              {tab === "ai" && <AiStudioView />}
              {tab === "library" && (
                <LibraryView initialSubTab={subTabHint ?? "pdfs"} onOpenInAi={handleOpenInAi} />
              )}
              {tab === "community" && <CommunityView initialSubTab={subTabHint ?? "groups"} />}
            </div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating Apple Liquid Glass Mobile Dock */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3.5 pb-3 pt-4 bg-gradient-to-t from-[#F6F2E9] via-[#F6F2E9]/90 to-transparent">
        <nav className="pointer-events-auto max-w-md mx-auto glass-dock rounded-[24px] p-1.5 grid grid-cols-5 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const isAi = item.id === "ai";
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setSubTabHint(undefined);
                }}
                className={`relative flex flex-col items-center justify-center py-2 rounded-[18px] cursor-pointer select-none transition-colors ${
                  active
                    ? isAi
                      ? "text-[#FDFCF9]"
                      : "text-[#1C1B19]"
                    : isAi
                      ? "text-[#B44722]"
                      : "text-[#7D776F]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-glass-lens"
                    transition={APPLE_SPRING}
                    className={`absolute inset-0 rounded-[18px] ${
                      isAi ? "glass-lens-terracotta" : "glass-lens"
                    }`}
                  />
                )}
                <Icon className="w-[19px] h-[19px] relative z-10" />
                <span className="text-[10px] font-medium mt-0.5 relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
