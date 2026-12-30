"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/lib/session";
import { useAll, vault } from "@/lib/vault";
import { dueAt, revisit } from "@/lib/studio";
import { useStudyPath } from "@/lib/hooks";
import { daysToExam } from "@/lib/path";
import { subjectById } from "@/lib/subjects";
import { resources, schoolYear, type Resource } from "@/lib/curriculum";
import { addTopic } from "@/lib/tutor";
import { Button, LinkButton, Meter, Field, SelectField, Sheet } from "../ui";
import { StudyText } from "../study-text";
import Reader from "../curriculum-reader";
import { Subject, useAI, Save } from "./shared";
export function Coach() {
  const p = useProfile(),
    { today, minutesToday, now } = useStudyPath(),
    ai = useAI();
  const due = useAll("attempt").filter((a) => !a.fixed && a.answer !== a.chosen && dueAt(a) <= now);
  const exam = daysToExam(p, now),
    left = Math.max(0, p.minutesPerDay - minutesToday);
  return (
    <>
      <section className="grid gap-3 rounded-3xl bg-wash p-5">
        <h2 className="text-2xl">{left} minutes left today</h2>
        <Meter label="Daily goal" value={minutesToday / Math.max(1, p.minutesPerDay)} />
        <p>
          {minutesToday} minutes studied{exam !== null && exam >= 0 ? " · " + exam + " days until your exam" : ""}
        </p>
      </section>
      {!!due.length && <LinkButton href="/app/studio/mistakes">Review {due.length} missed questions</LinkButton>}
      {today.map((t) => (
        <div key={t.topicId} className="flex items-center gap-3">
          <div className="flex-1">
            <strong>
              {t.title} · {t.minutes} min
            </strong>
            <p className="text-sm text-ink-2">{t.reason}</p>
          </div>
          <LinkButton look="soft" href={"/app/learn/" + t.topicId}>
            Start
          </LinkButton>
        </div>
      ))}
      {!today.length && (
        <LinkButton look="soft" href="/app/studio/tracker">
          Choose a curriculum topic
        </LinkButton>
      )}
      <Button
        disabled={ai.busy}
        onClick={() =>
          ai.ask(
            "As my Ghana study coach give a concrete plan for the remaining " +
              left +
              " minutes today. If zero, plan tomorrow instead. Exam days remaining: " +
              exam +
              ". Scheduled topics and weaknesses: " +
              today.map((t) => t.title + " " + t.reason).join(", ") +
              ". Missed examples: " +
              due
                .slice(0, 4)
                .map((t) => t.prompt)
                .join("; "),
          )
        }
      >
        Personalise with AI
      </Button>
      {ai.output}
      {ai.answer && !ai.busy && (
        <Save text={ai.answer} subject={p.subjects[0] || "other"} title={"Plan · " + new Date().toLocaleDateString()} />
      )}
    </>
  );
}
export function Tracker() {
  const p = useProfile(),
    router = useRouter(),
    topics = useAll("topic");
  const [subject, pick] = useState(p.subjects[0] || "core_maths"),
    [year, setYear] = useState(schoolYear(p.form) || 1),
    [query, search] = useState(""),
    [open, set] = useState<Resource | null>(null);
  const titles = new Map<string, Resource>();
  for (const r of resources.filter((r) => r.subject === subject && r.year === year && r.kind === "learner"))
    for (const t of r.topics) titles.set(t, r);
  const rows = [...titles].map(([title, row]) => ({
    title,
    row,
    topic: topics.find(
      (t) =>
        t.subjectId === subject &&
        t.title.toLowerCase() === title.toLowerCase() &&
        (!t.curriculumYear || t.curriculumYear === year),
    ),
  }));
  const mastered = rows.filter((r) => (r.topic?.mastery ?? 0) >= 0.8).length;
  return (
    <>
      <Subject value={subject} pick={pick} />
      <SelectField label="Year" value={year} onChange={(e) => setYear(+e.target.value)}>
        {[1, 2, 3].map((y) => (
          <option key={y} value={y}>
            SHS {y}
          </option>
        ))}
      </SelectField>
      <section className="rounded-3xl bg-wash p-5">
        <h2 className="mb-2 text-xl">
          {mastered} of {rows.length} indexed topics mastered
        </h2>
        <Meter value={mastered / (rows.length || 1)} label="Mastery" />
        <p className="mt-2 text-sm">Mastery starts at 80% on lesson checks. This index covers part of the syllabus.</p>
      </section>
      <Field label="Find a topic" type="search" value={query} onChange={(e) => search(e.target.value)} />
      {rows
        .filter((r) => r.title.toLowerCase().includes(query.toLowerCase()))
        .map(({ title, row, topic }) => (
          <section key={title} className="border-b border-line pb-4">
            <p className="text-sm text-ink-2">
              {row.label} · {topic?.mastery == null ? "Not assessed" : Math.round(topic.mastery * 100) + "%"}
            </p>
            <h2 className="my-2 text-xl">{title}</h2>
            <div className="flex flex-wrap gap-2">
              {!!row.paths.length && (
                <Button look="soft" onClick={() => set(row)}>
                  Read
                </Button>
              )}
              {["Learn", "Check"].map((action) => (
                <Button
                  key={action}
                  look={action === "Learn" ? "solid" : "soft"}
                  onClick={() => {
                    const id =
                      topic?.id ??
                      addTopic({
                        title,
                        subjectId: subject,
                        summary: "SHS " + year + " · " + subjectById(subject).name + " · " + title,
                        curriculumYear: year,
                      });
                    router.push("/app/learn/" + id + (action === "Check" ? "?check=1" : ""));
                  }}
                >
                  {action}
                </Button>
              ))}
            </div>
          </section>
        ))}
      {!rows.length && (
        <p>Topic headings aren’t available for this subject and year yet. Check the Ministry pages in the library.</p>
      )}
      <LinkButton href="/app/library?tab=curriculum">Open curriculum library</LinkButton>
      <Sheet open={!!open} title={open?.label || ""} onClose={() => set(null)}>
        {open && <Reader item={open} />}
      </Sheet>
    </>
  );
}
export function Mistakes() {
  const { now } = useStudyPath(),
    topics = useAll("topic");
  const missed = useAll("attempt")
    .filter((a) => a.chosen !== a.answer && !a.fixed)
    .sort((a, b) => dueAt(a) - dueAt(b));
  const [picked, choose] = useState<Record<string, number>>({}),
    [early, setEarly] = useState<Record<string, number>>({}),
    ai = useAI();
  const [selected, select] = useState("");
  const [limit, more] = useState(10);
  return (
    <>
      <p>
        {missed.filter((a) => dueAt(a) <= now).length} due · {missed.length} in review. Revisit after 1, 3, 7 and 14 days. Four
        successful scheduled reviews retire a question.
      </p>
      {!missed.length && <LinkButton href="/app/studio/exam">Try a practice paper</LinkButton>}
      {missed.slice(0, limit).map((a) => (
        <article key={a.id} className="grid gap-3 rounded-3xl border border-line p-5">
          <p className="text-sm text-ink-2">
            {topics.find((t) => t.id === a.topicId)?.title} ·{" "}
            {dueAt(a) <= now ? "Due now" : "Next " + new Date(dueAt(a)).toLocaleDateString()} · {a.reviewLevel || 0}/4
          </p>
          <StudyText text={a.prompt} />
          {a.options.map((o, i) => {
            const chosen = picked[a.id];
            const done = chosen != null;
            const isAnswer = done && i === a.answer;
            const isMiss = done && i === chosen && chosen !== a.answer;
            const look = isAnswer
              ? "border-yes bg-yes-wash font-medium"
              : isMiss
                ? "border-no bg-no-wash"
                : "border-transparent bg-wash hover:border-edge";
            return (
              <button
                key={i}
                type="button"
                className={`rounded-xl border-2 p-3 text-left transition-colors ${look}`}
                disabled={done}
                onClick={() => {
                  const due = dueAt(a);
                  choose((prev) => ({ ...prev, [a.id]: i }));
                  if (due <= now) {
                    vault.patch("attempt", a.id, revisit(a, i === a.answer, Date.now()));
                  } else {
                    setEarly((prev) => ({ ...prev, [a.id]: due }));
                  }
                }}
              >
                {o}
              </button>
            );
          })}
          {picked[a.id] != null && (
            <>
              <b className={picked[a.id] === a.answer ? "text-yes" : "text-no"}>
                {picked[a.id] === a.answer ? "Correct" : "Try again next time"}
              </b>
              {early[a.id] && (
                <p role="status" className="rounded-2xl bg-wash px-3.5 py-2.5 text-sm text-ink-2">
                  Early practice — good warm-up! This question is next due on{" "}
                  {new Date(early[a.id]).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, so your
                  scheduled SRS level will update once it is due.
                </p>
              )}
              <p>Original answer · {a.options[a.chosen] ?? "Skipped"}</p>
              <p>Correct · {a.options[a.answer]}</p>
              <StudyText text={a.explanation} />
              <Button
                disabled={ai.busy}
                onClick={() => {
                  select(a.id);
                  void ai.ask("Give me a similar practice problem with a hint, no solution: " + a.prompt);
                }}
              >
                Similar problem
              </Button>
              {selected === a.id && ai.output}
            </>
          )}
        </article>
      ))}
      {missed.length > limit && (
        <Button look="soft" onClick={() => more(limit + 10)}>
          More questions
        </Button>
      )}
    </>
  );
}
