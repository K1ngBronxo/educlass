"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { readCode } from "@/lib/codes";
import { useProfile } from "@/lib/session";
import { call } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { Button, Field, Problem } from "./ui";

/** One place for every code: a friend, a group, a live quiz, a family or a school. */
export function CodeBox({ start = "", quizOnly, onDone }: { start?: string; quizOnly?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const { name, role } = useProfile();
  const [parentRole, setParentRole] = useState(role === "parent");
  const [code, setCode] = useState(start);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [said, setSaid] = useState("");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    const read = readCode(code);
    setProblem("");
    setSaid("");
    if (!read || (quizOnly && read.kind !== "quiz")) {
      return setProblem(quizOnly ? "A quiz code has six numbers." : "That code does not look right. Check it and try again.");
    }
    setBusy(true);
    try {
      if (read.kind === "quiz") {
        await call("joinQuiz", { code: read.code, name });
        return router.push(`/app/quiz/${read.code}`);
      }
      if (read.kind === "group") return router.push(`/app/together/${await call<string>("joinGroup", { code: read.code, parentRole })}`);
      if (read.kind === "family") return router.push(`/app/family?code=${read.code}`);
      if (read.kind === "school") {
        await call("joinSchool", { code: read.code });
        return router.push("/app/school");
      }
      const other = await call<{ name: string; friends: boolean }>("askFriend", { code: read.code });
      setSaid(other.friends ? `You and ${other.name} are friends.` : `We asked ${other.name}. You will be friends when they accept.`);
      setCode("");
      onDone?.();
    } catch (err) {
      setProblem(problemText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void go(e)}>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            label={quizOnly ? "Quiz code" : "Invite code or @username"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={quizOnly ? "Six numbers" : "@username or code"}
            inputMode={quizOnly ? "numeric" : "text"}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
          />
        </div>
        <Button type="submit" className="min-h-13" disabled={busy || !code.trim()}>
          {code.startsWith("@")?"Request":"Join"}
        </Button>
      </div>
      {!quizOnly && readCode(code)?.kind === "group" && (
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={parentRole} onChange={(e) => setParentRole(e.target.checked)} /> I am a parent, not a
          student in this class
        </label>
      )}
      <div aria-live="polite">{said && <p className="mt-3 text-ink-2">{said}</p>}</div>
      {problem && <Problem text={problem} className="mt-3" />}
    </form>
  );
}
