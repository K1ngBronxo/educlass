"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cellText, study } from "@/lib/gradebook";
import { csv, type Report, saveAs, savePdf } from "@/lib/report";
import { subjectById } from "@/lib/subjects";
import { useLive, type Group } from "@/lib/together";
import { ClassFiles } from "./class-files";
import { type Act, type Coursework, date, TaskCard, WorkForm } from "./classwork";
import { Face } from "./face";
import { ArrowRight, Check, FileText, Plus, Users } from "./icons";
import { Invite } from "./invite";
import { Button, Field, Problem, Sheet } from "./ui";

type Study = ReturnType<typeof study>;
type Pupil = Study["pupils"][number];
const VIEWS = { overview: "Overview", work: "Work", grades: "Grades", students: "Students", files: "Files" };
type View = keyof typeof VIEWS;
const pct = (n: number | null) => (n === null ? "–" : `${n}%`);

export function TeacherDesk({ group, data, act, busy, warning, clear }: { group: Group; data: Coursework; act: Act; busy: boolean; warning: string; clear: () => void }) {
  const [view, look] = useState<View>("overview");
  const [setting, setWork] = useState(false);
  const [changing, change] = useState("");
  const [who, open] = useState("");
  const all = useMemo(() => study(data.items, data.roster, Date.now()), [data]);
  const pupil = all.pupils.find((p) => p.uid === who);
  const topics = all.topics.map((t) => t.topic);
  const editing = data.items.find((t) => t.id === changing);
  const start = () => {
    clear();
    setWork(true);
  };
  return (
    <div className="grid gap-5">
      <nav aria-label="Dashboard" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
        {Object.entries(VIEWS).map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-current={view === id ? "page" : undefined}
            onClick={(e) => {
              look(id as View);
              e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }}
            className="press min-h-11 shrink-0 rounded-full bg-wash px-4 text-[15px] font-semibold aria-[current]:bg-ink aria-[current]:text-bg"
          >
            {name}
            {id === "work" && all.toMark > 0 && ` · ${all.toMark} to mark`}
          </button>
        ))}
      </nav>
      {warning && !setting && !editing && !who && <Problem text={warning} />}

      {view === "overview" && <Overview {...{ group, all, look, start, open }} />}

      {view === "work" && (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl">Class work</h2>
            <Button onClick={start}>
              <Plus className="size-4" /> Set work
            </Button>
          </div>
          {!data.items.length && <p className="study-panel">Set a reading, homework or a quiz. Quizzes are marked for you.</p>}
          {data.items.map((item) => (
            <TaskCard key={item.id} item={item} teacher parent={false} roster={data.roster} act={act} busy={busy} groupId={group.id} subjectId={group.subjectId}>
              <div className="my-3 flex flex-wrap gap-2">
                <Button look="soft" onClick={() => { clear(); change(item.id); }}>
                  Edit
                </Button>
                <Button
                  look="plain"
                  disabled={busy}
                  onClick={() => confirm(`Delete “${item.title}”? The work and marks students have for it are deleted too.`) && void act("dropTask", { task: item.id })}
                >
                  Delete
                </Button>
              </div>
            </TaskCard>
          ))}
          {data.items.length === 40 && <p className="text-sm text-ink-2">Showing the latest 40 pieces of work. Marks and averages cover these.</p>}
        </>
      )}

      {view === "grades" && <Grades {...{ group, all, open }} />}
      {view === "students" && <Students {...{ group, data, all, act, busy, open }} />}
      {view === "files" && <ClassFiles group={group.id} subjectId={group.subjectId} />}

      <Sheet open={setting || !!editing} onClose={() => { setWork(false); change(""); }} title={editing ? "Edit this work" : "Set work"}>
        {warning && <Problem text={warning} className="mb-4" />}
        <WorkForm key={changing} group={group.id} task={editing} topics={topics} act={act} busy={busy} done={() => { setWork(false); change(""); look("work"); }} />
      </Sheet>
      <Sheet open={!!pupil} onClose={() => open("")} title={pupil?.name ?? ""}>
        {pupil && <PupilView group={group} all={all} pupil={pupil} />}
      </Sheet>
    </div>
  );
}

function Overview({ group, all, look, start, open }: { group: Group; all: Study; look: (v: View) => void; start: () => void; open: (uid: string) => void }) {
  const { pupils, support, topics, work } = all;
  const next = work.filter((t) => t.due > Date.now()).sort((a, b) => a.due - b.due)[0];
  return (
    <>
      <div className="academic-hero">
        <h2 className="text-2xl wrap-anywhere">{group.name}</h2>
        <p className="mt-1 text-[15px]">
          {group.subjectId && subjectById(group.subjectId).name}
          {group.school && ` · ${group.school}`}
        </p>
        <div className="mt-6 grid grid-cols-4 gap-2">
          {[
            [pupils.length, "Students"],
            [pct(all.average), "Average"],
            [all.toMark, "To mark"],
            [support.length, "Need you"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong className="block font-display text-[26px] leading-tight">{n}</strong>
              <span className="text-[14px]">{label}</span>
            </div>
          ))}
        </div>
      </div>
        <Link href="/app/studio/teacher" className="block rounded-2xl bg-wash p-4 font-semibold">Teacher assistant ↗</Link>
      {!group.school && (
        <Link href="/app/school" className="press flex items-center gap-3 rounded-2xl border border-line p-4 text-[15px] hover:bg-wash">
          <span className="flex-1">
            <b className="block">Not checked by a school yet</b>
            <span className="text-ink-2">Join your school so students and parents know this class is real.</span>
          </span>
          <ArrowRight className="size-5 shrink-0" />
        </Link>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={start}>
          <Plus className="size-4" /> Set work
        </Button>
        <Button look="soft" onClick={() => look("students")}>
          <Users className="size-5" /> Add students
        </Button>
        <Button look="soft" onClick={() => look("files")}>
          <FileText className="size-5" /> Share a file
        </Button>
      </div>

      <section>
        <h3 className="text-xl">Who needs you</h3>
        <p className="mt-1 text-[15px] text-ink-2">An average under 60%, missing work, or marks that are falling.</p>
        {support.length ? (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {support.map((p) => (
              <li key={p.uid}>
                <Row pupil={p} onOpen={open} detail={sentence(p.reasons)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 rounded-2xl bg-wash p-4">
            <Check className="size-5 shrink-0" />
            {pupils.some((p) => p.done) ? "Nobody right now." : "This fills in once students hand work in."}
          </p>
        )}
      </section>

      {topics.length > 0 && (
        <section>
          <h3 className="text-xl">Topics, hardest first</h3>
          <ul className="mt-3 grid gap-4">
            {topics.slice(0, 8).map((t) => {
              const params = new URLSearchParams({
                ...(group.subjectId ? { subject: group.subjectId } : {}),
                topic: t.topic,
                kind: "Homework",
              });
              return (
                <li key={t.topic}>
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 wrap-anywhere">{t.topic}</span>
                    <b>{t.score}%</b>
                  </div>
                  <Bar value={t.score} />
                  {t.score < 65 && (
                    <Link
                      href={`/app/studio/teacher?${params.toString()}`}
                      className="mt-1.5 inline-block text-sm font-semibold underline underline-offset-4 hover:opacity-80"
                    >
                      Draft remedial work →
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {next && (
        <p className="rounded-2xl bg-wash p-4">
          <b className="block">Next deadline</b>
          {next.title}, {date(next.due)}. {next.results.length} of {pupils.length} handed in.
        </p>
      )}
    </>
  );
}
const sentence = (reasons: string[]) => reasons.join(", ").replace(/^./, (c) => c.toUpperCase());

function Bar({ value }: { value: number }) {
  return (
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-press" aria-hidden="true">
      <div className="h-full rounded-full bg-gold" style={{ width: `${value}%` }} />
    </div>
  );
}

function Row({ pupil: p, onOpen, detail }: { pupil: Pupil; onOpen: (uid: string) => void; detail: string }) {
  return (
    <button type="button" onClick={() => onOpen(p.uid)} className="press flex min-h-16 w-full items-center gap-3 rounded-2xl py-2 text-left hover:bg-wash">
      <Face code={p.avatar} seed={p.uid} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          {p.name}
          {p.label && <span className="font-normal text-ink-2"> · {p.label}</span>}
        </span>
        <span className="block text-[15px] text-ink-2">{detail}</span>
      </span>
      <b className="shrink-0 pr-1">{pct(p.score)}</b>
    </button>
  );
}

const fileTitle = (group: Group, what: string) => `${group.name}, ${what}, ${new Date().toLocaleDateString("en-CA")}`;

function classReport(group: Group, all: Study): Report {
  const chunks: (typeof all.work)[] = [];
  for (let i = 0; i < Math.max(1, all.work.length); i += 6) chunks.push(all.work.slice(i, i + 6));
  return {
    title: `${group.name}: class report`,
    lines: [
      [group.subjectId && subjectById(group.subjectId).name, group.school].filter(Boolean).join(" · "),
      `${all.pupils.length} ${all.pupils.length === 1 ? "student" : "students"} · Average ${pct(all.average)} · ${all.work.length} pieces of work · ${all.toMark} to mark`,
    ].filter(Boolean),
    tables: [
      { name: "Students", widths: [5, 2, 2, 5], rows: [["Student", "Average", "Handed in", "Needs help because"], ...all.pupils.map((p) => [p.label ? `${p.name} (${p.label})` : p.name, pct(p.score), `${p.done} of ${all.work.length}`, sentence(p.reasons)])] },
      ...(all.topics.length ? [{ name: "Topics, hardest first", widths: [6, 2, 2], rows: [["Topic", "Average", "Pieces of work"], ...all.topics.map((t) => [t.topic, `${t.score}%`, String(t.tasks)])] }] : []),
      ...(all.work.length
        ? chunks.map((tasks, n) => ({
            name: n ? undefined : "Marks (%)",
            widths: [4, ...tasks.map(() => 2)],
            rows: [["Student", ...tasks.map((t) => t.title)], ...all.pupils.map((p) => [p.name, ...tasks.map((t) => cellText(p.cells[all.work.indexOf(t)]))])],
          }))
        : []),
    ],
  };
}
function pupilReport(group: Group, all: Study, p: Pupil, feedback: Map<string, string>): Report {
  return {
    title: p.name,
    lines: [
      [p.label, group.name, group.subjectId && subjectById(group.subjectId).name, group.school].filter(Boolean).join(" · "),
      `Average ${pct(p.score)} · Handed in ${p.done} of ${all.work.length}${p.missing.length ? ` · ${p.missing.length} missing` : ""}`,
    ],
    tables: [
      {
        name: "Work",
        widths: [5, 3, 2, 6],
        rows: [["Work", "Topic", "Mark", "Teacher’s feedback"], ...all.work.map((t, i) => [t.title, t.topic, cellText(p.cells[i]) + (p.cells[i].state === "score" ? "%" : ""), feedback.get(t.id) ?? ""])],
      },
    ],
  };
}

function Download({ make, name, children }: { make: () => Report; name: string; children: React.ReactNode }) {
  const [busy, wait] = useState(false);
  const [problem, warn] = useState("");
  return (
    <>
      <Button
        look="soft"
        disabled={busy}
        onClick={() => {
          wait(true);
          warn("");
          savePdf(make(), `${name}.pdf`)
            .catch(() => warn("We could not make the PDF on this device. Try the spreadsheet instead."))
            .finally(() => wait(false));
        }}
      >
        <FileText className="size-5" /> {busy ? "Making the PDF" : children}
      </Button>
      {problem && <Problem text={problem} />}
    </>
  );
}

function Grades({ group, all, open }: { group: Group; all: Study; open: (uid: string) => void }) {
  const { work, pupils } = all;
  if (!work.length || !pupils.length)
    return <p className="study-panel">{pupils.length ? "Marks show here once you set homework or a quiz." : "Add students first. Their marks show here."}</p>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Gradebook</h2>
        <div className="flex flex-wrap gap-2">
          <Download make={() => classReport(group, all)} name={fileTitle(group, "report")}>
            Class PDF
          </Download>
          <Button
            look="soft"
            onClick={() =>
              saveAs(
                new Blob([csv([["Student", "Label", ...work.map((t) => t.title), "Average"], ...pupils.map((p) => [p.name, p.label, ...p.cells.map(cellText), p.score ?? ""])])], { type: "text/csv" }),
                `${fileTitle(group, "marks")}.csv`,
              )
            }
          >
            Spreadsheet
          </Button>
        </div>
      </div>
      <div className="-mx-4 overflow-x-auto px-4" tabIndex={0} role="region" aria-label="Marks for every student">
        <table className="w-full border-separate border-spacing-0 text-[15px]">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-36 border-b border-ink bg-bg py-3 pr-3 text-left align-bottom">Student</th>
              <th scope="col" className="min-w-20 border-b border-ink px-3 py-3 text-right align-bottom">Average</th>
              {work.map((t) => (
                <th key={t.id} scope="col" className="max-w-32 min-w-24 border-b border-ink px-3 py-3 text-right align-bottom font-medium">
                  <span className="line-clamp-3 wrap-anywhere">{t.title}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pupils.map((p) => (
              <tr key={p.uid}>
                <th scope="row" className="sticky left-0 z-10 max-w-44 border-b border-line bg-bg pr-3 text-left font-medium">
                  <button type="button" className="min-h-12 w-full truncate text-left underline-offset-4 hover:underline" onClick={() => open(p.uid)}>
                    {p.name}
                  </button>
                </th>
                <td className="border-b border-line px-3 text-right font-semibold tabular-nums">{pct(p.score)}</td>
                {p.cells.map((c, i) => (
                  <td key={i} className={`border-b border-line px-3 text-right tabular-nums ${c.state === "missing" ? "text-no" : c.state === "waiting" ? "text-ink-2" : ""}`}>
                    {cellText(c) || <span aria-label={c.state === "before" ? "Set before they joined" : "Not handed in yet"}>·</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-bg py-3 text-left">Class average</th>
              <td className="px-3 text-right font-semibold">{pct(all.average)}</td>
              {work.map((t) => {
                const marks = t.results.flatMap((r) => (r.score === null ? [] : [r.score]));
                return <td key={t.id} className="px-3 text-right font-semibold">{pct(marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : null)}</td>;
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

function PupilView({ group, all, pupil: p }: { group: Group; all: Study; pupil: Pupil }) {
  const missing = p.missing.length;
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <Face code={p.avatar} seed={p.uid} className="size-20" />
        <div>
          <p className="font-display text-[28px] font-semibold">{pct(p.score)}</p>
          <p className="text-ink-2">
            {p.done} of {all.work.length} handed in{missing > 0 && `, ${missing} missing`}
          </p>
        </div>
      </div>
      {p.reasons.length > 0 && <p className="rounded-2xl bg-gold-wash p-4">{sentence(p.reasons)}.</p>}
      {p.marks.length > 1 && <Trend marks={p.marks} change={p.change} />}
      <ul className="divide-y divide-line border-y border-line">
        {all.work.map((t, i) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0">
              <span className="block wrap-anywhere">{t.title}</span>
              {t.topic && <span className="block text-[14px] text-ink-2">{t.topic}</span>}
            </span>
            <b className={`shrink-0 ${p.cells[i].state === "missing" ? "text-no" : ""}`}>
              {cellText(p.cells[i]) || (p.cells[i].state === "before" ? "Before they joined" : "Not yet")}
              {p.cells[i].state === "score" && "%"}
            </b>
          </li>
        ))}
      </ul>
      <PupilPdf {...{ group, all, pupil: p }} />
      <p className="text-[14px] text-ink-2">To mark work or write feedback, open the piece of work under Work.</p>
    </div>
  );
}
/** Feedback is kept with each piece of work, so it is fetched only when a report about one student is opened. */
function PupilPdf({ group, all, pupil }: { group: Group; all: Study; pupil: Pupil }) {
  const { data } = useLive<Record<string, string>>("feedbackFor", { group: group.id, person: pupil.uid }, 600_000);
  return (
    <div>
      <Download make={() => pupilReport(group, all, pupil, new Map(Object.entries(data ?? {})))} name={fileTitle(group, pupil.name)}>
        Student PDF
      </Download>
    </div>
  );
}

function Trend({ marks, change }: { marks: Pupil["marks"]; change: number | null }) {
  const seen = marks.slice(-12);
  const x = (i: number) => 12 + (i * 296) / (seen.length - 1);
  const y = (n: number) => 78 - n * 0.66;
  const words = change === null ? "Marks over time" : Math.abs(change) < 5 ? "Holding steady" : change > 0 ? `Up ${change} points lately` : `Down ${-change} points lately`;
  return (
    <figure>
      <figcaption className="mb-2 font-medium">{words}</figcaption>
      <svg viewBox="0 0 320 92" className="w-full" role="img" aria-label={`${words}. Marks from oldest to newest: ${seen.map((m) => m.score).join(", ")}.`}>
        {[0, 50, 100].map((n) => (
          <line key={n} x1="12" x2="308" y1={y(n)} y2={y(n)} stroke="var(--line)" />
        ))}
        <polyline points={seen.map((m, i) => `${x(i)},${y(m.score)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
        {seen.map((m, i) => (
          <circle key={i} cx={x(i)} cy={y(m.score)} r="4.500" fill="var(--gold)" stroke="var(--ink)" strokeWidth="1.800">
            <title>{`${m.title}: ${m.score}%`}</title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}

function Students({ group, data, all, act, busy, open }: { group: Group; data: Coursework; all: Study; act: Act; busy: boolean; open: (uid: string) => void }) {
  const [label, setLabel] = useState("");
  const [only, filter] = useState(false);
  const shown = only ? all.support : all.pupils;
  return (
    <>
      <div className="study-panel grid gap-4">
        <div>
          <h2 className="text-xl">Register a student</h2>
          <p className="mt-1 text-[15px] text-ink-2">Each student gets their own code. It works once and lasts seven days. Only you see the label.</p>
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void act("enrol", { label }, () => setLabel(""));
          }}
        >
          <div className="min-w-0 flex-1">
            <Field label="Name or student number" maxLength={48} value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <Button type="submit" className="min-h-13" disabled={!label.trim() || busy}>
            Make code
          </Button>
        </form>
        {data.pending.toReversed().map((p) => (
          <div key={p.id} className="grid gap-1">
            <div className="flex items-center justify-between gap-3">
              <b className="min-w-0 wrap-anywhere">{p.label}</b>
              <Button look="plain" disabled={busy} onClick={() => void act("enrol", { cancel: p.id })}>
                Cancel code
              </Button>
            </div>
            {p.expires > Date.now() ? <Invite code={p.code} text={`Register for ${group.name} on EduClass.`} /> : <p className="text-ink-2">This code has expired.</p>}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl">
          {all.pupils.length} {all.pupils.length === 1 ? "student" : "students"}
        </h2>
        {all.support.length > 0 && (
          <button type="button" aria-pressed={only} onClick={() => filter(!only)} className="press min-h-11 rounded-full bg-wash px-4 text-[15px] font-medium aria-pressed:bg-ink aria-pressed:text-bg">
            Need you · {all.support.length}
          </button>
        )}
      </div>
      {shown.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {shown.map((p) => (
            <li key={p.uid}>
              <Row pupil={p} onOpen={open} detail={`${p.done} handed in${p.missing.length ? `, ${p.missing.length} missing` : ""}`} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-[15px] text-ink-2">To remove someone, open People above. They are taken out at once and old invite links stop working.</p>
    </>
  );
}
