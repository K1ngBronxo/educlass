"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { APPLE_EASE, GlassButton, LiquidGlassTabs } from "@/components/glass-ui";
import { useEduClass } from "@/lib/educlass-store";

function AuthCard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { currentUser, ready, signInWithEmail, signUpWithEmail, signInWithGoogle, convexConnected } =
    useEduClass();

  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleName, setGoogleName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && currentUser) {
      router.replace(currentUser.onboarded ? "/app" : "/onboarding");
    }
  }, [ready, currentUser, router]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res =
      mode === "signup"
        ? signUpWithEmail(email, password)
        : signInWithEmail(email, password);
    if (!res.ok) {
      setError(res.error ?? "Authentication failed.");
      return;
    }
    router.push(mode === "signup" ? "/onboarding" : "/app");
  }

  function handleGoogleContinue(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = signInWithGoogle(googleEmail, googleName);
    if (!res.ok) {
      setError(res.error ?? "Google sign-in failed.");
      return;
    }
    setGoogleModalOpen(false);
    router.push("/onboarding");
  }

  return (
    <div className="min-h-screen bg-[#F6F2E9] flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-5 pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#57534E] hover:text-[#1C1B19] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to EDUCLASS
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: APPLE_EASE }}
          className="w-full max-w-[430px] glass-dock rounded-[24px] p-7 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <img
              src="/images/app_icon.png"
              alt="EDUCLASS"
              className="w-10 h-10 rounded-[12px] object-cover"
            />
            <div>
              <h1 className="font-display text-[22px] font-medium leading-tight">
                Student account
              </h1>
              <p className="text-[12.5px] text-[#57534E]">
                Unique UID · Personal NotebookLM workspace
              </p>
            </div>
          </div>

          <LiquidGlassTabs
            layoutId="auth-mode-tabs"
            className="w-full mb-6"
            value={mode}
            onChange={(v) => {
              setMode(v as "signin" | "signup");
              setError("");
            }}
            items={[
              { id: "signin", label: "Sign in" },
              { id: "signup", label: "Create account" },
            ]}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Student email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7D776F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ama.mensah@school.edu.gh"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] text-[#1C1B19] placeholder:text-[#7D776F] focus:outline-none focus:border-[#B44722] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#57534E] mb-1.5">
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#7D776F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] text-[#1C1B19] placeholder:text-[#7D776F] focus:outline-none focus:border-[#B44722] transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-[10px] bg-[#F7E5E2] text-[#B33629] text-[12.5px]">
                {error}
              </div>
            )}

            <GlassButton variant="tinted" size="md" type="submit" className="w-full">
              {mode === "signup" ? "Create student account" : "Sign in to workspace"}
              <ArrowRight className="w-4 h-4" />
            </GlassButton>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#1C1B19]/[0.08]" />
            <span className="text-[11.5px] text-[#7D776F]">or</span>
            <div className="h-px flex-1 bg-[#1C1B19]/[0.08]" />
          </div>

          {!googleModalOpen ? (
            <GlassButton
              variant="clear"
              size="md"
              type="button"
              className="w-full"
              onClick={() => setGoogleModalOpen(true)}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
              Continue with Google
            </GlassButton>
          ) : (
            <form
              onSubmit={handleGoogleContinue}
              className="p-4 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.1] space-y-3"
            >
              <p className="text-[12px] font-medium text-[#1C1B19]">
                Google Student Sign-In {convexConnected ? "(Convex OAuth)" : "(Local Preview)"}
              </p>
              <input
                type="email"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.12] text-[13px]"
              />
              <input
                type="text"
                required
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.12] text-[13px]"
              />
              <div className="flex gap-2">
                <GlassButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="flex-1"
                  onClick={() => setGoogleModalOpen(false)}
                >
                  Cancel
                </GlassButton>
                <GlassButton type="submit" variant="tinted" size="sm" className="flex-1">
                  Continue
                </GlassButton>
              </div>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-[#1C1B19]/[0.08] flex items-center gap-2 text-[11.5px] text-[#7D776F]">
            <ShieldCheck className="w-4 h-4 text-[#2D5947] shrink-0" />
            <span>
              Student portal only. Each signup issues a unique UID isolating your notes, PDFs, and
              study history.
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F2E9]" />}>
      <AuthCard />
    </Suspense>
  );
}
