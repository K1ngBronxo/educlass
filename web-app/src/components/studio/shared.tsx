"use client";
import { useCallback, useId, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { offeredSubjects } from "@/lib/subjects";
import { useProfile } from "@/lib/session";
import { newId, vault } from "@/lib/vault";
import { studioRuntime } from "@/lib/tutor-runtime";
import { AIProgressBar } from "../ai-progress";
import { GradualStudyText, StudyText } from "../study-text";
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
export function useAI(storageKey?: string) {
  const fallbackKey = useId();
  const pathname = usePathname();
  const key = storageKey ?? (pathname ? `page:${pathname}` : fallbackKey);
  const slot = useSyncExternalStore(
    studioRuntime.subscribe,
    () => studioRuntime.get(key),
    () => studioRuntime.get(key),
  );
  const ask = useCallback((text: string) => studioRuntime.ask(key, text), [key]);
  const set = useCallback((text: string) => studioRuntime.setAnswer(key, text), [key]);
  return {
    ask,
    busy: slot.busy,
    answer: slot.answer,
    set,
    output: (
      <>
        {slot.issue && <Problem text={slot.issue} />}
        {slot.busy && !slot.answer && (
          <AIProgressBar label="Preparing your study output" kind="studio" />
        )}
        {slot.answer &&
          (slot.busy || slot.fresh ? (
            <GradualStudyText text={slot.answer} streaming={slot.busy} startEmpty={slot.fresh} />
          ) : (
            <StudyText text={slot.answer} />
          ))}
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
