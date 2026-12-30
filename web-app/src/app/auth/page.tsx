"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountForm } from "@/components/account-form";
import { LinkButton, Problem, Wordmark } from "@/components/ui";
import { useSession } from "@/lib/session";

const GOOGLE_PROBLEMS: Record<string, string> = {
  session_missing: "Your browser didn’t save the sign-in. Open EduClass in your usual browser with cookies enabled and try again.",
  state_expired: "Sign-in expired. Start again here and finish in the same browser.",
  state_mismatch: "Another sign-in started. Close other sign-in tabs and try again here.",
  google_network_error: "We couldn’t reach Google. Please check your connection and retry.",
  google_cancelled: "Google sign-in was cancelled.",
  google_not_configured: "Google sign-in is not switched on yet.",
};

/** For students coming back, and for guests who want to keep their work. New students start at /onboarding. */
export default function AuthPage() {
  const router = useRouter();
  const { ready, session, google, accounts, offline, refresh } = useSession();
  const [problem, setProblem] = useState("");
  const guest = session?.provider === "guest";
  const possible = google || accounts;

  useEffect(() => {
    if (ready && session && !guest) router.replace("/app");
  }, [ready, session, guest, router]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code) setProblem(GOOGLE_PROBLEMS[code] ?? "Google sign-in did not finish. Try again.");
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 md:px-8">
        <Link href="/" aria-label="EduClass home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-20">
        <h1 className="text-[40px] md:text-[48px]">{guest ? "Keep your work safe" : "Welcome back"}</h1>
        <p className="mt-3 mb-8 text-[18px] text-ink-2">
          {guest
            ? "Your plan, notes and progress move into your account when you sign in."
            : !ready || possible
              ? "Sign in to pick up where you stopped."
              : "Accounts are not switched on yet. Your work stays on the device you started with."}
        </p>
        {(problem || offline) && (
          <Problem text={problem || "We could not reach EduClass. Check your connection."} onRetry={offline ? () => void refresh() : undefined} className="mb-5" />
        )}
        {ready && possible && <AccountForm key={guest ? "guest" : "back"} start={guest ? "signup" : "signin"} onDone={() => router.replace("/app")} />}
        {ready && (
          <LinkButton href={guest ? "/app" : "/onboarding"} look={possible ? "plain" : "solid"} size="lg" className="mt-3">
            {guest ? "Not now" : "I am new here"}
          </LinkButton>
        )}
        <p className="mt-8 text-center text-[14px] text-ink-3">
          <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
            Privacy Policy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-ink">
            Terms of Service
          </Link>
        </p>
      </main>
    </div>
  );
}
