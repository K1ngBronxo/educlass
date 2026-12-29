"use client";
import { useState } from "react";
import { resources, titleOf } from "@/lib/curriculum";
import Reader from "../curriculum-reader";
import { SelectField } from "../ui";
export default function ShareBook({ subject, message, pick }: { subject: string; message?: string; pick?: (s: string) => void }) {
  const [open, show] = useState(false);
  const books = resources.filter((r) => r.subject === subject && r.paths.length && r.kind === "learner");
  const label = (id: string) => "Curriculum PDF · " + id;
  if (message) {
    const book = books.find((b) => label(b.id) === message);
    return book ? (
      <div className="w-full">
        <button onClick={() => show(!open)}>
          {open ? "Close" : "Read"} {titleOf(book)}
        </button>
        {open && <Reader item={book} />}
      </div>
    ) : null;
  }
  if (!books.length) return null;
  return (
    <SelectField label="Share curriculum reading" value="" onChange={(e) => pick?.(e.target.value)}>
      <option value="">Choose a published PDF</option>
      {books.map((b) => (
        <option key={b.id} value={label(b.id)}>
          {titleOf(b)}
        </option>
      ))}
    </SelectField>
  );
}
