"use client";
import { useState, useRef, useEffect } from "react";
import { offeredSubjects } from "@/lib/subjects";
import { useProfile } from "@/lib/session";
import { newId, vault } from "@/lib/vault";
import { streamTutor, visibleText, problemText } from "@/lib/tutor";
import { StudyText } from "../study-text";
import { SelectField, Button, Problem } from "../ui";
export function Subject({ value, pick }: { value: string; pick: (s: string) => void }) {
  return (
    <SelectField label="Subject" value={value} onChange={(e) => pick(e.target.value)}>
      {offeredSubjects(useProfile()).map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </SelectField>
  );
}
export function useAI() {
  const [answer, set] = useState(""),
    [issue, warn] = useState(""),
    [busy, wait] = useState(false),
    control = useRef<AbortController | null>(null);
  useEffect(() => () => control.current?.abort(), []);
  async function ask(text: string) {
    control.current?.abort();
    const c = new AbortController();
    control.current = c;
    wait(true);
    warn("");
    set("");
    try {
      const response = visibleText(
        await streamTutor({ messages: [{ id: newId(), role: "student", text }], signal: c.signal }, (s) => set(visibleText(s))),
      );
      if (!c.signal.aborted) {
        set(response);
        return response;
      }
    } catch (e) {
      if (!c.signal.aborted) warn(problemText(e));
    } finally {
      if (!c.signal.aborted) wait(false);
    }
  }
  return {
    ask,
    busy,
    answer,
    set,
    output: (
      <>
        {issue && <Problem text={issue} />}
        {busy && <p role="status">Preparing a response…</p>}
        {answer && <StudyText text={answer} />}
      </>
    ),
  };
}
export function Save({ title, subject, text }: { title: string; subject: string; text: string }) {
  const [saved, set] = useState("");
  return (
    <Button
      look="soft"
      disabled={!text.trim() || saved === text}
      onClick={() => {
        vault.put("material", newId(), {
          title,
          subjectId: subject,
          from: "note",
          text,
          createdAt: Date.now(),
          topicsReady: false,
        });
        set(text);
      }}
    >
      {saved === text ? "Saved in Library" : "Save to Library"}
    </Button>
  );
}
