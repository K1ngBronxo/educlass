"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, Problem, Wordmark } from "@/components/ui";
import { carryWorkToAccount, useSession } from "@/lib/session";

const GOOGLE_PROBLEMS: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled.",
  google_not_configured: "Google sign-in is not switched on yet.",
};

export default function AuthPage() {
  const router = useRouter();
  const { ready, session, google, accounts, offline, refresh } = useSession();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const guest = session?.provider === "guest";

  useEffect(() => {
    if (ready && session && !guest) router.replace("/app");
  }, [ready, session, guest, router]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code) setProblem(GOOGLE_PROBLEMS[code] ?? "Google sign-in did not finish. Try again.");
  }, []);

  async function enter(url: string, body?: object) {
    setBusy(true);
    setProblem("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "That did not work. Try again.");
      }
      if (guest) carryWorkToAccount();
      await refresh();
      router.replace("/app");
    } catch (err) {
      setProblem(err instanceof TypeError ? "You seem to be offline. Connect and try again." : (err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 md:px-8">
        <Link href="/" aria-label="EduClass home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-20">
        <h1 className="text-[40px] md:text-[48px]">{guest ? "Keep your work safe" : "Start learning"}</h1>
        <p className="mt-3 mb-8 text-[18px] text-ink-2">
          {guest
            ? "Your notes and progress move into your account when you sign in."
            : google || accounts
              ? "An account keeps your work if you change phones."
              : "It takes about two minutes to set up."}
        </p>

        {(problem || offline) && (
          <Problem text={problem || "We could not reach EduClass. Check your connection."} onRetry={offline ? () => void refresh() : undefined} className="mb-5" />
        )}

        <div className="grid gap-3">
          {google && (
            <a
              href="/api/auth/google"
              onClick={() => guest && carryWorkToAccount()}
              className="press inline-flex min-h-14 items-center justify-center rounded-full bg-ink px-7 text-[17px] font-semibold text-bg hover:opacity-85"
            >
              Continue with Google
            </a>
          )}

          {accounts && (
            <form
              className={`grid gap-4 ${google ? "mt-5 border-t border-line pt-7" : ""}`}
              onSubmit={(e) => {
                e.preventDefault();
                void enter("/api/auth/email", { mode, email, password });
              }}
            >
              <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Field
                label={mode === "signup" ? "Choose a password, 8 characters or more" : "Password"}
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="submit" size="lg" look={google ? "soft" : "solid"} disabled={busy}>
                {mode === "signup" ? "Create account" : "Sign in"}
              </Button>
              <Button look="plain" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
                {mode === "signup" ? "I already have an account" : "I am new here"}
              </Button>
            </form>
          )}

          {ready && !guest && (
            <Button
              size="lg"
              look={google || accounts ? "plain" : "solid"}
              disabled={busy || offline}
              onClick={() => void enter("/api/auth/guest")}
            >
              Start without an account
            </Button>
          )}
          {ready && !guest && <p className="text-center text-[15px] text-ink-2">Without an account, your work stays on this device.</p>}
        </div>
      </main>
    </div>
  );
}
