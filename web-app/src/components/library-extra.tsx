"use client";

import { useState } from "react";
import { BOOKS } from "@/data/books";
import { subjectById, SUBJECTS } from "@/lib/subjects";
import type { Topic } from "@/lib/types";
import { videoSearch } from "@/lib/videos";
import { Out, SubjectIcon, Youtube } from "./icons";
import { Button, Field } from "./ui";

export function WatchLink({ topic, subjectId, className = "" }: { topic: string; subjectId: string; className?: string }) {
  return (
    <a
      href={videoSearch(topic, subjectById(subjectId).name, subjectById(subjectId).trade)}
      target="_blank"
      rel="noreferrer"
      className={`press inline-flex min-h-14 items-center gap-2 rounded-full bg-wash px-6 text-[17px] font-semibold hover:bg-press ${className}`}
    >
      <Youtube className="size-6" /> Watch a video
    </a>
  );
}

export function Videos({ topics }: { topics: Topic[] }) {
  const [find, setFind] = useState("");
  const own = find.trim();
  const shown = [...topics].sort((a, b) => (b.lastStudied ?? 0) - (a.lastStudied ?? 0)).filter((t) => t.title.toLowerCase().includes(own.toLowerCase()));
  return (
    <div>
      <p className="mb-5 text-[18px] text-ink-2">Pick a topic to see short lessons on it on YouTube.</p>
      <Field label="Find a topic" hideLabel placeholder="Find a topic" type="search" value={find} onChange={(e) => setFind(e.target.value)} maxLength={80} />
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {shown.map((t) => (
          <Row key={`${t.subjectId}${t.title}`} href={videoSearch(t.title, subjectById(t.subjectId).name, subjectById(t.subjectId).trade)} icon={t.subjectId} title={t.title} note={subjectById(t.subjectId).name} />
        ))}
        {own.length > 2 && !shown.some((t) => t.title.toLowerCase() === own.toLowerCase()) && <Row href={videoSearch(own, "")} icon="other" title={own} note="Look for this on YouTube" />}
      </ul>
    </div>
  );
}

export function Books({ mine }: { mine: string[] }) {
  const [find, setFind] = useState("");
  const [all, setAll] = useState(false);
  const text = find.trim().toLowerCase();
  const stocked = SUBJECTS.filter((s) => BOOKS.some((b) => b.subjects.includes(s.id)));
  // Searching looks everywhere. Otherwise only their course shows, until they ask for more.
  const subjects = stocked
    .filter((s) => all || text || mine.includes(s.id))
    .sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)))
    .map((s) => ({ ...s, books: BOOKS.filter((b) => b.subjects.includes(s.id) && `${b.title} ${s.name}`.toLowerCase().includes(text)) }))
    .filter((s) => s.books.length);
  return (
    <div>
      <p className="mb-5 max-w-[56ch] text-[18px] text-ink-2">
        Free textbooks from OpenStax at Rice University. They were written for American schools and colleges, so let your syllabus decide which chapters to read. The files are large.
      </p>
      <Field label="Find a book or subject" hideLabel placeholder="Find a book or subject" type="search" value={find} onChange={(e) => setFind(e.target.value)} maxLength={80} />
      {subjects.map((s) => (
        <section key={s.id} className="mt-8">
          <h2 className="flex items-center gap-2.5 text-[22px]">
            <SubjectIcon id={s.id} className="size-7" /> {s.name}
          </h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {s.books.map((b) => (
              <li key={b.slug} className="flex flex-wrap items-center gap-x-5 py-2">
                <span className="min-w-0 flex-1 basis-full pt-2 text-[18px] sm:basis-48 sm:pb-2 font-medium">{b.title}</span>
                <a href={`https://openstax.org/details/books/${b.slug}`} target="_blank" rel="noreferrer" aria-label={`Read ${b.title} online`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                  Read online
                </a>
                <a href={b.pdf} target="_blank" rel="noreferrer" aria-label={`Open the PDF of ${b.title}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                  PDF
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!subjects.length && <p className="mt-6 text-ink-2">{text ? "No free book for that yet." : "No free book for your course yet."} Add your own PDF under My notes.</p>}
      {!all && !text && stocked.some((s) => !mine.includes(s.id)) && (
        <Button look="soft" className="mt-8" onClick={() => setAll(true)}>
          Show books for other subjects
        </Button>
      )}
    </div>
  );
}

function Row({ href, icon, title, note }: { href: string; icon: string; title: string; note: string }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noreferrer" className="group flex items-center gap-4 py-4">
        <SubjectIcon id={icon} className="size-7" />
        <span className="min-w-0 flex-1">
          <span className="block text-[18px] font-semibold wrap-anywhere underline-offset-4 group-hover:underline">{title}</span>
          <span className="block text-[15px] text-ink-2">{note}</span>
        </span>
        <Out className="size-4 shrink-0 text-ink-3" />
      </a>
    </li>
  );
}
