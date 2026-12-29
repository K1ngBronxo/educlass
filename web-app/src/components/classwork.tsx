"use client";
import { useState } from "react";
import { call, useLive, type Group } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { ACCEPT, readFiles } from "@/lib/files";
import { newId, vault } from "@/lib/vault";
import { Button, Field, TextArea, Problem, Sheet, Thinking, SelectField } from "./ui";
import { Invite } from "./invite";
import { FileText, Plus, Users } from "./icons";

const types = { homework: "Homework", quiz: "Quiz", material: "Material" };
type Kind = keyof typeof types;
type Result = { id: string; uid: string; response: string; at: number; score: number | null; feedback: string };
type Task = {
  id: string;
  kind: Kind;
  title: string;
  body: string;
  due: number;
  questions: { prompt: string; options: string[] }[];
  results: Result[];
};
type Data = {
  teacher: boolean;
  parent: boolean;
  items: Task[];
  roster: { name: string; uid: string; label: string; joined: number }[];
  pending: { id: string; label: string; code: string; expires: number }[];
};
type Action = (action: string, body: object, done?: () => void) => Promise<void>;
const avg = (a: number[]) => (a.length ? Math.round(a.reduce((s, n) => s + n, 0) / a.length) : null);
const date = (n: number) => new Date(n).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const emptyQuestion = () => ({ prompt: "", options: ["", "", "", ""], answer: 0 });

export function Classwork({ group }: { group: Group }) {
  const { data, problem, refresh } = useLive<Data>("coursework", { group: group.id }, 30000);
  const [modal, show] = useState<"register" | "task" | null>(null);
  const [problemTextLocal, warn] = useState("");
  const [busy, wait] = useState(false);
  const [label, setLabel] = useState("");
  const [supportOnly, filter] = useState(false);
  const act: Action = async (action, body, done) => {
    if (busy) return;
    wait(true);
    warn("");
    try {
      await call(action, { ...body, group: group.id });
      await refresh();
      done?.();
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  };
  if (!data || problem)
    return (
      <div className="p-5">
        {problem ? <Problem text={problem} onRetry={() => void refresh()} /> : <Thinking label="Opening classwork" />}
      </div>
    );
  const { teacher, items, roster, pending, parent } = data;
  const students = roster.map((s) => {
    const results = items.flatMap((t) => t.results.filter((r) => r.uid === s.uid));
    const marks = results.flatMap((r) => (r.score === null ? [] : [r.score]));
    const missing = items.filter(
      (t) => t.kind !== "material" && t.due > s.joined && t.due < Date.now() && !t.results.some((r) => r.uid === s.uid),
    );
    const score = avg(marks);
    return { ...s, score, missing, results, help: missing.length > 0 || (score !== null && score < 60) };
  });
  const attention = students.filter((s) => s.help).length;
  const mean = avg(students.flatMap((s) => (s.score === null ? [] : [s.score])));
  const error = problemTextLocal && <Problem text={problemTextLocal} />;
  return (
    <section className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-20">
      {teacher ? (
        <>
          <div className="academic-hero">
            <p className="text-xs font-bold uppercase tracking-widest">Teacher dashboard</p>
            <h2 className="mt-2 text-2xl">{group.name}</h2>
            <div className="mt-6 grid grid-cols-3 gap-2">
              {[
                [students.length, "Students"],
                [mean === null ? "—" : mean + "%", "Mean grade"],
                [attention, "Check in"],
              ].map(([n, label]) => (
                <div key={label}>
                  <strong className="block text-3xl">{n}</strong>
                  <span className="text-sm">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                warn("");
                show("task");
              }}
            >
              <Plus className="size-4" />
              Post work
            </Button>
            <Button
              look="soft"
              onClick={() => {
                warn("");
                show("register");
              }}
            >
              <Users className="size-5" />
              Register students
            </Button>
          </div>
          <details className="study-panel" open={attention > 0}>
            <summary className="cursor-pointer font-semibold">Student progress · {attention} to check in with</summary>
            <p className="my-3 text-sm text-ink-2">
              Check in when a graded average falls below 60% or a deadline passes without a submission. Ungraded work is
              excluded.
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={supportOnly} onChange={(e) => filter(e.target.checked)} />
              Show only students needing support
            </label>
            {!students.length && <p className="mt-4 text-sm">Send a registration or class code to start your roster.</p>}
            {students
              .filter((s) => !supportOnly || s.help)
              .map((s) => (
                <div key={s.uid} className="mt-4 border-t border-line pt-3">
                  <div className="flex justify-between gap-3">
                    <strong className="wrap-anywhere">
                      {s.name}
                      {s.label && " · " + s.label}
                    </strong>
                    <b>{s.score === null ? "—" : s.score + "%"}</b>
                  </div>
                  <div className="my-2 h-2 overflow-hidden rounded-full bg-press">
                    <div className={s.help ? "h-full bg-gold" : "h-full bg-yes"} style={{ width: (s.score ?? 0) + "%" }} />
                  </div>
                  <p className="text-sm text-ink-2">
                    {s.results.length} submitted {s.help && " · Check in"}
                  </p>
                  {s.missing.length > 0 && (
                    <p className="text-sm text-no">Missing {s.missing.map((t) => t.title).join(", ")}</p>
                  )}
                </div>
              ))}
          </details>
          <Sheet
            title={modal === "register" ? "Register students" : "Post classwork"}
            open={!!modal}
            onClose={() => show(null)}
          >
            {modal === "register" && (
              <div className="grid gap-4">
                <p>
                  Send each student their own single-use code. They enter it in Together within seven days. Only you see the
                  roster label.
                </p>
                <Field
                  label="Roster label or student number"
                  maxLength={48}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <Button disabled={!label.trim() || busy} onClick={() => act("enrol", { label }, () => setLabel(""))}>
                  Generate code
                </Button>
                {pending.toReversed().map((p) => (
                  <div key={p.id}>
                    <b>{p.label}</b>
                    {p.expires > Date.now() ? <Invite code={p.code} text={"Register for " + group.name} /> : <p>Expired</p>}
                    <Button look="plain" disabled={busy} onClick={() => act("enrol", { cancel: p.id })}>
                      Revoke
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {modal === "task" && <Publish act={act} busy={busy} done={() => show(null)} />}
            {error}
          </Sheet>
        </>
      ) : (
        <h2 className="text-2xl">Classwork</h2>
      )}
      {!modal && error}
      {teacher && <h3 className="text-xl">Recent classwork</h3>}
      {!items.length && (
        <div className="study-panel">
          <FileText className="mb-3 size-8" />
          {teacher
            ? "Post a reading, homework or a quiz for this class."
            : "Your teacher’s assignments and readings will appear here."}
        </div>
      )}
      {items.map((item) => (
        <TaskCard
          key={item.id}
          {...{ item, teacher, parent, roster, act, busy }}
          groupId={group.id}
          subjectId={group.subjectId}
        />
      ))}
      {items.length === 40 && <p className="text-sm">Showing the latest 40 posts. Progress covers these posts.</p>}
    </section>
  );
}

function Publish({ act, busy, done }: { act: Action; busy: boolean; done: () => void }) {
  const [kind, choose] = useState<Kind>("homework"),
    [title, name] = useState(""),
    [body, write] = useState(""),
    [due, dateTo] = useState("");
  const [questions, set] = useState([emptyQuestion()]);
  const [loading, load] = useState(false),
    [status, tell] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void act(
          "setTask",
          { kind, title, body, due: kind === "material" || !due ? 0 : new Date(due).getTime(), questions },
          done,
        );
      }}
    >
      <SelectField label="Type" value={kind} onChange={(e) => choose(e.target.value as Kind)}>
        {Object.entries(types).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </SelectField>
      <Field label="Title" required maxLength={100} value={title} onChange={(e) => name(e.target.value)} />
      {kind !== "material" && (
        <Field
          label="Deadline (optional, local time)"
          type="datetime-local"
          value={due}
          onChange={(e) => dateTo(e.target.value)}
        />
      )}
      <label className="grid gap-2 text-sm">
        Import text from a PDF, photo, Markdown or text file
        <input
          className="w-full rounded-xl bg-wash p-3"
          type="file"
          disabled={loading}
          accept={ACCEPT}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            load(true);
            try {
              const result = await readFiles([f], tell);
              write(result.text.slice(0, 30000));
              if (!title) name(f.name.slice(0, 100));
              tell(
                result.text.length > 30000
                  ? "Review the first 30,000 characters before sharing."
                  : (result.note ?? "Review extracted text before publishing."),
              );
            } catch (err) {
              tell(problemText(err));
            } finally {
              load(false);
            }
          }}
        />
      </label>
      {status && (
        <p className="text-sm" role="status">
          {status}
        </p>
      )}
      <TextArea
        label={kind === "material" ? "Reading" : "Instructions"}
        required={kind !== "quiz"}
        maxLength={30000}
        value={body}
        onChange={(e) => write(e.target.value)}
      />
      {kind === "quiz" && (
        <>
          {questions.map((q, i) => {
            function patch(p: Partial<typeof q>) {
              set(questions.map((v, j) => (i === j ? { ...v, ...p } : v)));
            }
            return (
              <fieldset className="grid gap-2 rounded-2xl border border-line p-3" key={i}>
                <Field
                  required
                  label={"Question " + (i + 1)}
                  maxLength={400}
                  value={q.prompt}
                  onChange={(e) => patch({ prompt: e.target.value })}
                />
                {q.options.map((o, j) => (
                  <Field
                    key={j}
                    required
                    label={"Choice " + (j + 1)}
                    maxLength={120}
                    value={o}
                    onChange={(e) => patch({ options: q.options.map((v, k) => (j === k ? e.target.value : v)) })}
                  />
                ))}
                <SelectField label="Correct choice" value={q.answer} onChange={(e) => patch({ answer: +e.target.value })}>
                  {q.options.map((_, j) => (
                    <option key={j} value={j}>
                      {j + 1}
                    </option>
                  ))}
                </SelectField>
                {questions.length > 1 && (
                  <Button look="plain" onClick={() => set(questions.filter((_, j) => i !== j))}>
                    Remove question
                  </Button>
                )}
              </fieldset>
            );
          })}
          {questions.length < 10 && (
            <Button look="soft" onClick={() => set([...questions, emptyQuestion()])}>
              Add question
            </Button>
          )}
        </>
      )}
      <Button type="submit" disabled={busy || loading}>
        Publish to class
      </Button>
    </form>
  );
}

function TaskCard({
  item: t,
  teacher,
  parent,
  roster,
  act,
  busy,
  subjectId,
  groupId,
}: {
  groupId: string;
  item: Task;
  teacher: boolean;
  parent: boolean;
  roster: Data["roster"];
  act: Action;
  busy: boolean;
  subjectId: string;
}) {
  const [answers, set] = useState<number[]>([]),
    [response, write] = useState(""),
    [saved, save] = useState(false);
  const [reviewId, open] = useState("");
  const review = useLive<{ response: string; feedback?: string }>(
    "review",
    { group: groupId, submission: reviewId },
    60000,
    !!reviewId,
  );
  const mine = t.results[0],
    closed = !!t.due && Date.now() > t.due;
  return (
    <details className="study-panel">
      <summary className="cursor-pointer">
        <span className="font-semibold">{t.title}</span>
        <span className="mt-1 block text-sm text-ink-2">
          {types[t.kind]}
          {t.due ? " · Due " + date(t.due) : ""}
          {t.kind !== "material" &&
            !parent &&
            (teacher
              ? " · " + t.results.length + " submitted"
              : mine
                ? mine.score === null
                  ? " · Awaiting grade"
                  : " · " + mine.score + "%"
                : closed
                  ? " · Closed"
                  : " · Open")}
        </span>
      </summary>
      <p className="my-4 whitespace-pre-wrap wrap-anywhere">{t.body}</p>
      {t.kind === "material" ? (
        <Button
          look="soft"
          disabled={saved}
          onClick={() => {
            vault.put("material", newId(), {
              title: t.title,
              text: t.body,
              subjectId,
              from: "note",
              topicsReady: false,
              createdAt: Date.now(),
            });
            save(true);
          }}
        >
          {saved ? "Saved to library" : "Save to library"}
        </Button>
      ) : (
        <>
          {t.questions.map((q, i) => (
            <fieldset key={i} className="my-4 grid gap-2" disabled={teacher || parent || !!mine || closed}>
              <legend className="mb-2 font-semibold">
                {i + 1}. {q.prompt}
              </legend>
              {q.options.map((o, j) => (
                <label key={j} className="flex items-center gap-2 rounded-xl bg-wash p-3">
                  <input
                    type="radio"
                    name={t.id + i}
                    checked={answers[i] === j}
                    onChange={() => {
                      const next = answers.slice();
                      next[i] = j;
                      set(next);
                    }}
                  />
                  {o}
                </label>
              ))}
            </fieldset>
          ))}
          {teacher
            ? t.results.map((r) => (
                <div key={r.id} className="mt-3 space-y-3 border-t border-line pt-3">
                  <b>
                    {roster.find((s) => s.uid === r.uid)?.name} · {r.score === null ? "Ungraded" : r.score + "%"}
                  </b>
                  <Button look="soft" onClick={() => open(reviewId === r.id ? "" : r.id)}>
                    {reviewId === r.id ? "Close" : "Review"}
                  </Button>
                  {reviewId === r.id &&
                    (review.problem ? (
                      <Problem text={review.problem} />
                    ) : !review.data ? (
                      <Thinking label="Loading submission" />
                    ) : (
                      <>
                        <p className="whitespace-pre-wrap wrap-anywhere">{review.data.response}</p>
                        {t.kind === "homework" && (
                          <form
                            className="grid gap-2"
                            onSubmit={(e) => {
                              e.preventDefault();
                              const f = new FormData(e.currentTarget);
                              void act(
                                "markWork",
                                { submission: r.id, score: Number(f.get("score")), feedback: f.get("feedback") },
                                () => open(""),
                              );
                            }}
                          >
                            <Field
                              label="Grade (%)"
                              name="score"
                              type="number"
                              min={0}
                              max={100}
                              required
                              defaultValue={r.score ?? ""}
                            />
                            <TextArea
                              label="Private feedback"
                              name="feedback"
                              maxLength={800}
                              defaultValue={review.data.feedback}
                            />
                            <Button type="submit" disabled={busy}>
                              Save grade
                            </Button>
                          </form>
                        )}
                      </>
                    ))}
                </div>
              ))
            : !parent &&
              (mine ? (
                <div className="rounded-xl bg-wash p-4">
                  <p className="whitespace-pre-wrap wrap-anywhere">{mine.response}</p>
                  {mine.feedback && <p className="mt-3 font-semibold">{mine.feedback}</p>}
                </div>
              ) : (
                !closed && (
                  <>
                    {t.kind === "homework" && (
                      <TextArea
                        label="Your work"
                        value={response}
                        maxLength={3000}
                        onChange={(e) => write(e.target.value)}
                      />
                    )}
                    <Button
                      className="mt-3"
                      disabled={
                        busy ||
                        (t.kind === "homework" ? !response.trim() : t.questions.some((_, i) => answers[i] === undefined))
                      }
                      onClick={() => act("handIn", { task: t.id, answers, response })}
                    >
                      Submit once
                    </Button>
                  </>
                )
              ))}
        </>
      )}
    </details>
  );
}
