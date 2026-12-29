"use client";

import { useState } from "react";
import { CORE, PROGRAMMES, SUBJECTS, subjectById } from "@/lib/subjects";
import { SubjectIcon } from "./icons";
import { Choice } from "./ui";

/** Shows the subjects for the student's programme first, with the rest one tap away. */
export function SubjectPicker({
  programme,
  value,
  onChange,
  startOpen = false,
}: {
  programme: string;
  value: string[];
  onChange: (subjects: string[]) => void;
  /** Show every subject from the start */
  startOpen?: boolean;
}) {
  const [all, setAll] = useState(startOpen);
  const likely = [...CORE, ...(PROGRAMMES.find((p) => p.name === programme)?.electives ?? [])];
  const shown = all
    ? [...likely, ...SUBJECTS.map((s) => s.id).filter((id) => !likely.includes(id))]
    : [...likely, ...value.filter((id) => !likely.includes(id))];
  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((id) => (
        <Choice key={id} on={value.includes(id)} onClick={() => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])}>
          <span className="flex items-center gap-2.5">
            <SubjectIcon id={id} />
            {subjectById(id).name}
          </span>
        </Choice>
      ))}
      {!all && (
        <button type="button" onClick={() => setAll(true)} className="press min-h-12 px-3 font-medium underline underline-offset-4">
          More subjects
        </button>
      )}
    </div>
  );
}
