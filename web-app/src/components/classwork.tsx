"use client";
import Link from "next/link";
import { useState } from "react";
import { FILE_KINDS, sizeText, UPLOAD_ACCEPT } from "@/lib/file-kinds";
import { readFiles } from "@/lib/files";
import { type Pupil, questionStats, type Task } from "@/lib/gradebook";
import { call, useLive, type Group } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { upload } from "@/lib/uploads";
import { newId, vault } from "@/lib/vault";
import { ClassFiles } from "./class-files";
import { FilePreview } from "./file-preview";
import { FileText } from "./icons";
import { Segments } from "./segments";
import { TeacherDesk } from "./teacher-desk";
import { Button, Field, TextArea, Problem, Thinking, SelectField } from "./ui";

const types = { homework: "Homework", quiz: "Quiz", material: "Material" };
type Kind = keyof typeof types;
export interface Coursework {
  teacher: boolean;
  parent: boolean;
  items: Task[];
  roster: Pupil[];
  pending: { id: string; label: string; code: string; expires: number }[];
}
export type Act = (action: string, body: object, done?: () => void) => Promise<void>;
export const date = (n: number) => new Date(n).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const emptyQuestion = () => ({ prompt: "", options: ["", "", "", ""], answer: 0 });

export function Classwork({ group }: { group: Group }) {
  const { data, problem, refresh } = useLive<Coursework>("coursework", { group: group.id }, 45_000);
  const [warning, warn] = useState("");
  const [busy, wait] = useState(false);
  const act: Act = async (action, body, done) => {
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
  if (!data)
    return (
      <div className="p-5">
        {problem ? <Problem text={problem} onRetry={() => void refresh()} /> : <Thinking label="Opening classwork" />}
      </div>
    );
  const shared = { group, data, act, busy, warning, clear: () => warn("") };
  return (
    <section className="min-h-0 flex-1 overflow-y-auto px-4 pb-20">
      {problem && <Problem text={problem} className="mb-4" onRetry={() => void refresh()} />}
      {data.teacher ? <TeacherDesk {...shared} /> : <StudentWork {...shared} />}
    </section>
  );
}

function StudentWork({ group, data, act, busy, warning }: { group: Group; data: Coursework; act: Act; busy: boolean; warning: string }) {
  const [view, look] = useState<"work" | "files">("work");
  const now = Date.now();
  const todo = data.items.filter((t) => t.kind !== "material" && !t.results.length && (!t.due || t.due > now)).length;
  return (
    <div className="grid gap-5">
      <Segments label="Classwork" value={view} onChange={look} options={[{ id: "work", name: "Work" }, { id: "files", name: "Files" }]} />
      {view === "files" ? (
        <ClassFiles group={group.id} subjectId={group.subjectId} />
      ) : (
        <>
          <div>
            <h2 className="text-2xl">Classwork</h2>
            <p className="mt-1 text-ink-2">
              {data.parent ? "You can see what is set. " : todo ? `${todo} to hand in.` : data.items.length ? "You are up to date." : ""}
              {data.parent && (
                <Link href="/app/family" className="underline">
                  Link with your child to see their marks
                </Link>
              )}
            </p>
          </div>
          {warning && <Problem text={warning} />}
          {!data.items.length && (
            <div className="study-panel">
              <FileText className="mb-3 size-8" />
              Your teacher’s assignments and readings will appear here.
            </div>
          )}
          {data.items.map((item) => (
            <TaskCard key={item.id} item={item} parent={data.parent} roster={[]} act={act} busy={busy} groupId={group.id} subjectId={group.subjectId} />
          ))}
        </>
      )}
    </div>
  );
}

/** Setting new work, or changing what is already set. */
export function WorkForm({ group, task, topics, act, busy, done }: { group: string; task?: Task; topics: string[]; act: Act; busy: boolean; done: () => void }) {
  const local = (n: number) => (n ? new Date(n - new Date(n).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "");
  const [kind, choose] = useState<Kind>(task?.kind ?? "homework"),
    [title, name] = useState(task?.title ?? ""),
    [body, write] = useState(task?.body ?? ""),
    [topic, about] = useState(task?.topic ?? ""),
    [due, dateTo] = useState(local(task?.due ?? 0));
  const [file, attach] = useState<{ id: string; name: string } | null>(task?.file ?? null);
  const [questions, set] = useState([emptyQuestion()]);
  const [loading, load] = useState(""),
    [status, tell] = useState("");

  async function add(f: File) {
    load("Uploading");
    tell("");
    try {
      const kept = await upload(f, { group, folder: "Classwork", onProgress: (p) => load(p < 1 ? `Uploading ${Math.round(p * 100)}%` : "Checking the file") });
      attach(kept);
      if (!title) name(f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 100));
      tell("Students can open the original.");
    } catch (err) {
      tell(problemText(err));
    }
    load("");
  }
  async function words(f: File) {
    load("Reading the file");
    tell("");
    try {
      const result = await readFiles([f], load);
      write(result.text.slice(0, 30000));
      if (!title) name(f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 100));
      tell(result.text.length > 30000 ? "Review the first 30,000 characters before sharing." : (result.note ?? "Review the words before publishing."));
    } catch (err) {
      tell(problemText(err));
    }
    load("");
  }
  const pick = "block w-full rounded-xl bg-wash p-3 text-[15px] file:mr-3 file:rounded-full file:border-0 file:bg-press file:px-4 file:py-2 file:font-semibold file:text-ink";

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const words = { title, body, topic, file: file?.id ?? "", due: kind === "material" || !due ? 0 : task && due === local(task.due) ? task.due : new Date(due).getTime() };
        void (task ? act("editTask", { task: task.id, ...words }, done) : act("setTask", { kind, questions, ...words }, done));
      }}
    >
      {!task && (
        <SelectField label="Type" value={kind} onChange={(e) => choose(e.target.value as Kind)}>
          {Object.entries(types).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
      )}
      <Field label="Title" required maxLength={100} value={title} onChange={(e) => name(e.target.value)} />
      <Field label="Topic (optional)" maxLength={60} value={topic} list="topics" placeholder="Cell division" onChange={(e) => about(e.target.value)} />
      <datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
      {kind !== "material" && (
        <Field label="Deadline (optional, your time)" type="datetime-local" value={due} onChange={(e) => dateTo(e.target.value)} />
      )}
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl bg-wash p-3">
          <FileText className="size-6 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <Button look="plain" onClick={() => attach(null)}>
            Take off
          </Button>
        </div>
      ) : (
        <label className="grid gap-2 text-sm font-medium">
          Attach a file for students to open (optional)
          <input className={pick} type="file" disabled={!!loading} accept={UPLOAD_ACCEPT} onChange={(e) => e.target.files?.[0] && void add(e.target.files[0])} />
        </label>
      )}
      <TextArea
        label={kind === "material" ? "Reading" : "Instructions"}
        required={kind !== "quiz" && !file}
        maxLength={30000}
        value={body}
        onChange={(e) => write(e.target.value)}
      />
      <label className="grid gap-2 text-sm font-medium">
        Or fill that in from a PDF, Word, PowerPoint, photo or text file
        <input className={pick} type="file" disabled={!!loading} onChange={(e) => e.target.files?.[0] && void words(e.target.files[0])} />
      </label>
      {(loading || status) && (
        <p className="text-sm" role="status">
          {loading || status}
        </p>
      )}
      {task?.kind === "quiz" && <p className="text-sm text-ink-2">Questions stay as they are, because marks depend on them.</p>}
      {!task && kind === "quiz" && (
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
      <Button type="submit" size="lg" disabled={busy || !!loading}>
        {task ? "Save changes" : "Publish to class"}
      </Button>
    </form>
  );
}

export function TaskCard({
  item: t,
  teacher = false,
  parent,
  roster,
  act,
  busy,
  subjectId,
  groupId,
  children,
}: {
  children?: React.ReactNode;
  groupId: string;
  item: Task;
  teacher?: boolean;
  parent: boolean;
  roster: Pupil[];
  act: Act;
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
  const [opened, showFile] = useState(false);
  const stats = teacher && t.kind === "quiz" ? questionStats(t) : null;
  const mine = t.results[0],
    closed = !!t.due && Date.now() > t.due;
  return (
    <details className="study-panel">
      <summary className="cursor-pointer">
        <span className="font-semibold">{t.title}</span>
        <span className="mt-1 block text-sm text-ink-2">
          {types[t.kind]}
          {t.topic && " · " + t.topic}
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
      {t.body && <p className="my-4 whitespace-pre-wrap wrap-anywhere">{t.body}</p>}
      {t.file && (
        <Button look="soft" className="my-3 max-w-full" onClick={() => showFile(true)}>
          <FileText className="size-5 shrink-0" />
          <span className="truncate">{t.file.name}</span>
          <span className="shrink-0 font-normal text-ink-2">
            {FILE_KINDS[t.file.kind]?.name} · {sizeText(t.file.size)}
          </span>
        </Button>
      )}
      <FilePreview file={opened ? t.file : null} onClose={() => showFile(false)} />
      {children}
      {t.kind === "material" ? (
        t.body && <Button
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
                <label key={j} className={`flex min-h-12 items-center gap-2 rounded-xl p-3 ${q.answer === j ? "bg-yes-wash text-yes" : "bg-wash"}`}>
                  <input
                    type="radio"
                    name={t.id + i}
                    checked={(mine ? mine.answers[i] : answers[i]) === j}
                    onChange={() => {
                      const next = answers.slice();
                      next[i] = j;
                      set(next);
                    }}
                  />
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {o}
                    {q.answer === j && <span className="sr-only"> (right answer)</span>}
                  </span>
                  {stats && <span className="shrink-0 text-[14px]">{stats[i].picks[j]} chose this</span>}
                </label>
              ))}
              {stats?.[i].right !== null && stats && <p className="text-[15px] text-ink-2">{stats[i].right}% got this right</p>}
            </fieldset>
          ))}
          {teacher
            ? t.results.map((r) => (
                <div key={r.id} className="mt-3 space-y-3 border-t border-line pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <b className="min-w-0 wrap-anywhere">
                      {roster.find((s) => s.uid === r.uid)?.name} · {r.score === null ? "To mark" : r.score + "%"}
                    </b>
                    <Button look="soft" onClick={() => open(reviewId === r.id ? "" : r.id)}>
                      {reviewId === r.id ? "Close" : r.score === null ? "Mark" : "Review"}
                    </Button>
                  </div>
                  {reviewId === r.id &&
                    (review.problem ? (
                      <Problem text={review.problem} />
                    ) : !review.data ? (
                      <Thinking label="Loading submission" />
                    ) : (
                      <>
                        <p className="whitespace-pre-wrap wrap-anywhere">{review.data.response}</p>
                        {
                          <form
                            className="grid gap-3"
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
                            {t.kind === "homework" && (
                              <Field label="Grade (%)" name="score" type="number" min={0} max={100} required defaultValue={r.score ?? ""} />
                            )}
                            <TextArea
                              label="Private feedback, for this student and parents they linked"
                              name="feedback"
                              maxLength={800}
                              defaultValue={review.data.feedback}
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button type="submit" disabled={busy}>
                                {t.kind === "homework" ? "Save grade" : "Save feedback"}
                              </Button>
                              <Button
                                look="plain"
                                disabled={busy}
                                onClick={() => confirm("Hand this back? Their work and mark are removed so they can do it again.") && void act("reopen", { submission: r.id }, () => open(""))}
                              >
                                Let them try again
                              </Button>
                            </div>
                          </form>
                        }
                      </>
                    ))}
                </div>
              ))
            : !parent &&
              (mine ? (
                <div className="rounded-xl bg-wash p-4">
                  {t.kind === "homework" && <p className="whitespace-pre-wrap wrap-anywhere">{mine.response}</p>}
                  <p className="font-semibold">{mine.score === null ? "Handed in. Your teacher has not marked it yet." : `You got ${mine.score}%.`}</p>
                  {mine.feedback && <p className="mt-2 whitespace-pre-wrap wrap-anywhere">Your teacher says: {mine.feedback}</p>}
                  {t.kind === "quiz" && t.questions.some((q) => q.answer === undefined) && !!t.due && (
                    <p className="mt-2 text-[15px] text-ink-2">The right answers show after the deadline.</p>
                  )}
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
                      Hand in
                    </Button>
                    <p className="mt-2 text-[15px] text-ink-2">You can hand this in once, so check it first.</p>
                  </>
                )
              ))}
        </>
      )}
    </details>
  );
}
