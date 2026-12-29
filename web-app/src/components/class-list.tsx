"use client";

import { useState } from "react";
import { subjectById } from "@/lib/subjects";
import { call, when, type ClassRow } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { SubjectIcon } from "./icons";
import { Button, Problem } from "./ui";

/** Classes happening now come first. Before the teacher starts, there is no way in. */
export function ClassList({ classes, admin, onChange }: { classes: ClassRow[]; admin?: boolean; onChange?: () => void }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState("");

  async function move(id: string, to: "live" | "over") {
    setBusy(id);
    setProblem("");
    try {
      await call("moveClass", { id, to });
      onChange?.();
    } catch (err) {
      setProblem(problemText(err));
    }
    setBusy("");
  }

  return (
    <>
      {problem && <Problem text={problem} className="mb-3" />}
      <ul className="grid gap-3">
        {classes.map((c) => (
          <li key={c.id} className={`rounded-3xl p-5 ${c.live ? "bg-ink text-bg" : "border border-line"}`}>
            <div className="flex items-start gap-4">
              <SubjectIcon id={c.subjectId} className="mt-0.5 size-7" />
              <div className="min-w-0 flex-1">
                <p className="text-[18px] leading-snug font-semibold wrap-anywhere">{c.title}</p>
                <p className={`mt-1 text-[15px] ${c.live ? "opacity-80" : "text-ink-2"}`}>
                  {subjectById(c.subjectId).name} with {c.teacher}
                  {c.groupName && `, ${c.groupName}`}
                </p>
                <p className="mt-1 text-[15px] font-medium">{c.live ? "Happening now" : when(c.at)}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {c.live ? (
                <a
                  href={c.link}
                  target="_blank"
                  rel="noreferrer"
                  className="press inline-flex min-h-11 items-center rounded-full bg-bg px-5 text-[15px] font-semibold text-ink"
                >
                  Join class
                </a>
              ) : (
                !admin && <p className="rounded-full bg-wash px-4 py-2 text-[15px] text-ink-2">Class has not started yet</p>
              )}
              {admin && !c.live && (
                <Button disabled={busy === c.id} onClick={() => void move(c.id, "live")}>
                  Start class
                </Button>
              )}
              {admin && (
                <button
                  type="button"
                  disabled={busy === c.id}
                  onClick={() => void move(c.id, "over")}
                  className="press min-h-11 rounded-full px-4 text-[15px] font-semibold opacity-80 hover:opacity-100"
                >
                  {c.live ? "End class" : "Cancel"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
