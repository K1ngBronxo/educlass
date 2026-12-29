"use client";

import { useState } from "react";
import { CORE, courseSubjects, offeredSubjects, subjectById, searchTerms, subjectTerms } from "@/lib/subjects";
import { SubjectIcon } from "./icons";
import { Choice, Field } from "./ui";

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
  const [query, search] = useState("");
  const words = searchTerms(query);
  const course = courseSubjects(programme);
  const likely = course.length ? course : CORE;
  const rest = all || words.length ? offeredSubjects({ programme, subjects: value }).map((x) => x.id) : value;
  const shown = [...new Set([...likely, ...value, ...rest])].filter((id) =>
    words.every((w) => subjectTerms(id).some((t) => t.startsWith(w))),
  );
  return (
    <div className="flex flex-wrap gap-2">
      <div className="mb-2 w-full">
        <Field
          hideLabel
          label="Search subjects"
          type="search"
          placeholder="Search subjects or familiar names"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {!shown.length && <p>No subjects found. Try another spelling.</p>}
      {shown.map((id) => (
        <Choice
          key={id}
          on={value.includes(id)}
          onClick={() => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])}
        >
          <span className="flex items-center gap-2.5 text-left">
            <SubjectIcon id={id} />
            {subjectById(id).name}
          </span>
        </Choice>
      ))}
      {!all && !words.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="press min-h-12 px-3 font-medium underline underline-offset-4"
        >
          More subjects
        </button>
      )}
    </div>
  );
}
