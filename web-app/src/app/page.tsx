"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { APPLE_EASE, APPLE_SPRING, GlassButton, SubjectPill } from "@/components/glass-ui";
import { CURATED_PDFS, LIVE_CLASSES, SUBJECTS } from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

function GoogleIcon() {
  return (
    <span className="w-5 h-5 rounded-full bg-white inline-flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(28,27,25,0.14)]">
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.1c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
    </span>
  );
}

export default function LandingPage() {
  const { currentUser, ready } = useEduClass();
  const router = useRouter();
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const deskY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -24]);
  const cardY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, 18]);

  const workspaceHref = !ready
    ? "/auth"
    : currentUser
      ? currentUser.onboarded
        ? "/app"
        : "/onboarding"
      : "/auth?mode=signup";

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1C1B19]">
      {/* Scene Hero: opens cleanly with zero floating top bar */}
      <section ref={heroRef} className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-16 lg:pt-14 lg:pb-24">
          {/* Quiet inline brand mark (no sticky bar) */}
          <div className="flex items-center justify-between gap-4 mb-10 lg:mb-12">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/images/app_icon.png"
                alt="EDUCLASS"
                className="w-8 h-8 rounded-[9px] object-cover"
              />
              <span className="text-[14px] font-semibold tracking-[0.16em] text-[#1C1B19]">
                EDUCLASS
              </span>
            </Link>

            {currentUser ? (
              <GlassButton
                variant="tinted"
                size="sm"
                onClick={() => router.push(currentUser.onboarded ? "/app" : "/onboarding")}
              >
                Open workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </GlassButton>
            ) : (
              <Link
                href="/auth"
                className="text-[13.5px] font-medium text-[#57534E] hover:text-[#1C1B19] transition-colors"
              >
                Sign in
              </Link>
            )}
          </div>

          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, ease: APPLE_EASE }}
              className="lg:col-span-6 relative z-10"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.09] text-[12px] text-[#57534E] mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2D5947]" />
                Ghanaian SHS · WASSCE NotebookLM Workspace
              </div>

              <h1 className="font-display text-[40px] sm:text-[54px] font-medium leading-[1.05] text-[#1C1B19]">
                Your WASSCE desk, grounded in your own notes
              </h1>

              <p className="mt-5 text-[16px] leading-[1.62] text-[#57534E] max-w-[56ch]">
                Upload SHS PDFs and class notes into a personal NotebookLM workspace powered by{" "}
                <span className="text-[#1C1B19] font-medium">Gemini Helium</span>, watch curated
                YouTube teaching sessions, compete on live WASSCE leaderboards, and revise inside
                Discord-style study groups on your own unique student account.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {currentUser ? (
                  <GlassButton
                    variant="tinted"
                    size="lg"
                    onClick={() => router.push(workspaceHref)}
                  >
                    Continue to EDUCLASS
                    <ArrowRight className="w-4 h-4" />
                  </GlassButton>
                ) : (
                  <>
                    <GlassButton
                      variant="tinted"
                      size="lg"
                      onClick={() => {
                        window.location.href = "/api/auth/google";
                      }}
                    >
                      <GoogleIcon />
                      Continue with Google
                    </GlassButton>
                    <GlassButton
                      variant="clear"
                      size="lg"
                      onClick={() => router.push("/auth?mode=signup")}
                    >
                      Student email sign up
                      <ArrowRight className="w-4 h-4" />
                    </GlassButton>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-[#7D776F]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2D5947]" />
                  Google OAuth 2.0 PKCE + unique student UID
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#B44722]" />
                  Gemini Helium 1M-context AI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#334B69]" />
                  8 WASSCE subjects ready
                </span>
              </div>
            </motion.div>

            {/* Layered Spatial Hero Composition (ScrollCraft Depth Planes) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.62, ease: APPLE_EASE, delay: 0.08 }}
              className="lg:col-span-6 relative"
            >
              <div className="relative rounded-[24px] overflow-hidden border border-[#1C1B19]/[0.09] bg-[#F6F2E9] shadow-[0_24px_60px_-28px_rgba(28,27,25,0.22)]">
                <motion.div style={{ y: deskY }} className="will-change-transform">
                  <img
                    src="/images/hero_desk.jpg"
                    alt="SHS study desk with exercise notebook, scientific calculator, compass, and textbooks"
                    className="w-full h-[330px] sm:h-[395px] object-cover object-right scale-[1.04]"
                  />
                </motion.div>

                {/* Foreground Frosted Liquid Glass Product Preview Card */}
                <motion.div
                  style={{ y: cardY }}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...APPLE_SPRING, delay: 0.24 }}
                  className="absolute left-4 bottom-4 right-4 sm:right-auto sm:w-[308px] glass-dock rounded-[18px] p-4 will-change-transform"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2D5947]">
                      <img src="/icons/notebook.png" alt="" className="w-4 h-4" />
                      EduClass AI · Gemini Helium
                    </span>
                    <span className="font-mono-num text-[10.5px] text-[#7D776F]">
                      2 PDFs active
                    </span>
                  </div>
                  <p className="text-[13px] font-medium text-[#1C1B19] leading-snug">
                    &ldquo;Find the turning points of y = x³ − 3x² − 9x + 5 and classify each.&rdquo;
                  </p>
                  <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-[6px] bg-[#EEE9DF] text-[10.5px] text-[#57534E]">
                      E-Maths Calculus · Sec 2
                    </span>
                    <span className="px-2 py-0.5 rounded-[6px] bg-[#E7EFEA] text-[10.5px] text-[#2D5947]">
                      WAEC Marking Scheme
                    </span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Subject Strip */}
      <section className="border-y border-[#1C1B19]/[0.08] bg-[#FDFCF9]/70 py-4">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex items-center gap-2.5 overflow-x-auto">
          <span className="text-[12px] font-medium text-[#7D776F] shrink-0 mr-2">
            WASSCE subjects
          </span>
          {SUBJECTS.map((s) => (
            <SubjectPill key={s.id} subjectId={s.id} />
          ))}
        </div>
      </section>

      {/* Feature Bento: Asymmetric Editorial Rhythm */}
      <section id="notebook-ai" className="max-w-6xl mx-auto px-5 sm:px-6 py-16 lg:py-20">
        <div className="max-w-xl mb-10">
          <p className="text-[12px] font-medium text-[#B44722] mb-2">Built for real study sessions</p>
          <h2 className="font-display text-[30px] sm:text-[36px] font-medium leading-[1.12]">
            Everything an SHS student needs in one calm workspace
          </h2>
        </div>

        <div className="grid md:grid-cols-12 gap-5">
          {/* Wide Feature 1: NotebookLM Studio */}
          <div className="md:col-span-7 paper-card rounded-[20px] p-6 flex flex-col justify-between overflow-hidden relative">
            <div className="flex items-start justify-between gap-4">
              <div className="max-w-[52ch]">
                <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#2D5947] mb-2">
                  <BookOpen className="w-4 h-4" />
                  Personal NotebookLM Studio
                </div>
                <h3 className="font-display text-[23px] font-medium">
                  Upload PDFs & class notes, generate Study Guides and Flashcards
                </h3>
                <p className="text-[14px] text-[#57534E] mt-2 leading-relaxed">
                  Every student account stores its own uploaded PDFs and pasted notes. Toggle active
                  sources and ask Gemini Helium for cited explanations, 5-card flashcard decks, or
                  WASSCE practice drills.
                </p>
              </div>
              <img
                src="/icons/notebook.png"
                alt=""
                className="w-14 h-14 shrink-0 hidden sm:block"
              />
            </div>
            <div className="mt-5 rounded-[14px] overflow-hidden border border-[#1C1B19]/[0.08]">
              <img
                src="/images/ai_studio_banner.jpg"
                alt="Open study notebook with diagrams, highlighter and pencil"
                className="w-full h-44 object-cover object-right"
              />
            </div>
          </div>

          {/* Narrow Feature 2: Live Quizzes */}
          <div className="md:col-span-5 paper-card rounded-[20px] p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#B44722] mb-2">
                <CheckCircle2 className="w-4 h-4" />
                Live WASSCE Quiz Rooms
              </div>
              <h3 className="font-display text-[23px] font-medium">
                Timed drills with real multi-student leaderboards
              </h3>
              <p className="text-[14px] text-[#57534E] mt-2 leading-relaxed">
                Compete on curated WAEC objective banks or host custom rooms for your study group.
                Every submission ranks real signed-in students by school and score.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-center bg-[#F6F2E9] rounded-[14px] p-4 border border-[#1C1B19]/[0.06]">
              <img
                src="/images/quiz_spot.png"
                alt="Brass stopwatch and exam sheet"
                className="w-36 h-36 object-contain"
              />
            </div>
          </div>

          {/* Feature 3: Classes & YouTube Tutorials */}
          <div id="classes" className="md:col-span-5 paper-card rounded-[20px] p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#334B69] mb-2">
                <Play className="w-4 h-4" />
                Classes & Short Tutorials
              </div>
              <h3 className="font-display text-[22px] font-medium">
                {LIVE_CLASSES.length} verified YouTube lessons & group-assigned schedules
              </h3>
              <p className="text-[14px] text-[#57534E] mt-2 leading-relaxed">
                Stream Khan Academy, Organic Chemistry Tutor, CrashCourse, and WASSCE Past Paper
                workshops alongside group-scheduled sessions with countdown gates.
              </p>
            </div>
            <div className="mt-5 rounded-[14px] overflow-hidden border border-[#1C1B19]/[0.08]">
              <img
                src="/images/classes_cover.jpg"
                alt="Sunlit Ghanaian classroom chalkboard"
                className="w-full h-40 object-cover"
              />
            </div>
          </div>

          {/* Feature 4: Discord-style Groups, Real Friends & Edu News GH */}
          <div id="community" className="md:col-span-7 paper-card rounded-[20px] p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="max-w-[52ch]">
                <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#633D58] mb-2">
                  <Users className="w-4 h-4" />
                  Discord-style Study Groups & Edu News GH
                </div>
                <h3 className="font-display text-[22px] font-medium">
                  #general rooms, admin sub-channels, real friends & GES/WAEC bulletins
                </h3>
                <p className="text-[14px] text-[#57534E] mt-2 leading-relaxed">
                  Create a study group with an open{" "}
                  <code className="font-mono-num text-[12.5px] bg-[#EEE9DF] px-1.5 py-0.5 rounded">
                    #general
                  </code>{" "}
                  room and focused sub-groups, search real classmates by school or subject, and read
                  verified Ghanaian education bulletins.
                </p>
              </div>
              <img src="/icons/groups.png" alt="" className="w-12 h-12 shrink-0 hidden sm:block" />
            </div>
            <div className="mt-5 grid sm:grid-cols-2 gap-3">
              <div className="rounded-[14px] overflow-hidden border border-[#1C1B19]/[0.08]">
                <img
                  src="/images/groups_cover.jpg"
                  alt="Library study table"
                  className="w-full h-36 object-cover"
                />
              </div>
              <div className="rounded-[14px] overflow-hidden border border-[#1C1B19]/[0.08]">
                <img
                  src="/images/news_cover.jpg"
                  alt="School noticeboard"
                  className="w-full h-36 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-20">
        <div className="glass-panel rounded-[24px] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#2D5947] mb-2">
              <FileText className="w-4 h-4" />
              {CURATED_PDFS.length} WASSCE study PDFs included
            </div>
            <h2 className="font-display text-[26px] sm:text-[30px] font-medium">
              Claim your student UID and start revising
            </h2>
            <p className="text-[14px] text-[#57534E] mt-1 max-w-[54ch]">
              Sign in with Google or student email, pick your SHS school and subjects, and open your
              personal workspace in under 30 seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {currentUser ? (
              <GlassButton
                variant="tinted"
                size="lg"
                onClick={() => router.push(workspaceHref)}
              >
                Open workspace
                <ArrowRight className="w-4 h-4" />
              </GlassButton>
            ) : (
              <>
                <GlassButton
                  variant="tinted"
                  size="lg"
                  onClick={() => {
                    window.location.href = "/api/auth/google";
                  }}
                >
                  <GoogleIcon />
                  Continue with Google
                </GlassButton>
                <GlassButton
                  variant="clear"
                  size="lg"
                  onClick={() => router.push("/auth?mode=signup")}
                >
                  Email sign up
                </GlassButton>
              </>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1C1B19]/[0.08] py-6 px-5 sm:px-6 text-[12.5px] text-[#7D776F]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>EDUCLASS · Ghanaian SHS Study SaaS (Next.js · Convex · Gemini Helium)</span>
          <span>Student accounts only · Signed HttpOnly sessions</span>
        </div>
      </footer>
    </div>
  );
}
