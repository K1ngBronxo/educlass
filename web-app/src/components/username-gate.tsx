"use client";

import { useState } from "react";
import { useProfile, useSession } from "@/lib/session";
import { call } from "@/lib/together";
import { problemText } from "@/lib/problem";
import { Button, Field, Problem } from "./ui";

const HANDLE_RE = /^[a-z][a-z0-9_.]{2,18}[a-z0-9]$/;

export function UsernameGate() {
  const profile = useProfile();
  const { username, usernameDuplicate, refresh, session } = useSession();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");

  const clean = input.trim().toLowerCase().replace(/^@/, "");
  const valid = HANDLE_RE.test(clean);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setIssue("");
    try {
      const displayName = profile.role === "parent" ? "Parent" : profile.name || session?.name || "Student";
      await call("hello", {
        name: displayName,
        role: profile.role,
        age: profile.age ?? undefined,
        avatar: profile.avatar || undefined,
      });
      await call("claimTag", { handle: clean, name: displayName });
      await refresh();
    } catch (err) {
      setIssue(problemText(err));
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[28px] border border-line bg-bg p-6 shadow-lift md:p-8">
      <p className="text-[13px] font-semibold tracking-wide text-ink-3 uppercase">
        {usernameDuplicate ? "Username change required" : "One account, one username"}
      </p>
      <h1 className="mt-2 text-[28px] md:text-[32px]">
        {usernameDuplicate ? "Pick a new unique username" : "Choose your unique username"}
      </h1>
      <p className="mt-3 text-[16px] text-ink-2">
        {usernameDuplicate
          ? `Another account registered @${username} before you. Every person on EduClass must be tied to one unique username across the app — choose a new one to continue.`
          : "Every person on EduClass is tied to one permanent, unique @username across study groups, competitions, and chats."}
      </p>

      <form onSubmit={submit} className="mt-6 grid gap-4">
        <Field
          label="Your unique username"
          value={input}
          maxLength={21}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="@kwame.studies"
          onChange={(e) => {
            setInput(e.target.value);
            if (issue) setIssue("");
          }}
        />
        <p className="text-[14px] text-ink-2">
          4–20 characters: start with a letter, use lowercase letters, numbers, dots or underscores, and end with a letter or number.
        </p>
        {clean && !valid && (
          <p className="text-[14px] text-no">
            Username must be 4–20 characters, starting with a letter and ending with a letter or number.
          </p>
        )}
        {issue && <Problem text={issue} />}
        <Button type="submit" size="lg" disabled={busy || !valid}>
          {busy ? "Checking availability…" : usernameDuplicate ? "Save new username" : "Claim my username"}
        </Button>
      </form>
    </div>
  );
}
