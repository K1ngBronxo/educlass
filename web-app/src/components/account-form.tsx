"use client";

import { useState } from "react";
import { carryWorkToAccount, useSession } from "@/lib/session";
import { vault } from "@/lib/vault";
import { LOGOS } from "@/data/logos";
import { Button, Field, Problem } from "./ui";

/** Google and email, whichever this deployment has switched on. */
export function AccountForm({
  start,
  onDone,
  beforeLeaving,
}: {
  start: "signup" | "signin";
  onDone: () => void;
  /** Runs before the browser goes to Google */
  beforeLeaving?: () => void;
}) {
  const { session, google, accounts, refresh } = useSession();
  const guest = session?.provider === "guest";
  const [mode, setMode] = useState(start);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function enter() {
    setBusy(true);
    setProblem("");
    try {
      const res = await fetch("/api/auth/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "That did not work. Try again.");
      }
      if (guest) carryWorkToAccount();
      await refresh();
      onDone();
    } catch (err) {
      setProblem(err instanceof TypeError ? "You seem to be offline. Connect and try again." : (err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      {problem && <Problem text={problem} />}
      {google && (
        <a
          href="/api/auth/google"
          onClick={() => {
            beforeLeaving?.();
            if (guest) carryWorkToAccount();
            vault.flush();
          }}
          className="press inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-ink px-7 text-[17px] font-semibold text-bg hover:opacity-85"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
            <path d={LOGOS.google} />
          </svg>
          Continue with Google
        </a>
      )}
      {accounts && (
        <form
          className={`grid gap-4 ${google ? "mt-4 border-t border-line pt-6" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            void enter();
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
            {mode === "signup" ? "I already have an account" : "Create an account instead"}
          </Button>
        </form>
      )}
    </div>
  );
}
