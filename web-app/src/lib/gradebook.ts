/** Everything a teacher's dashboard works out from one class. No server calls, so it can be tested on its own. */
export interface Result {
  id: string;
  uid: string;
  response: string;
  at: number;
  score: number | null;
  feedback: string;
  answers: number[];
}
export interface Task {
  id: string;
  kind: "homework" | "quiz" | "material";
  title: string;
  body: string;
  due: number;
  topic: string;
  at: number;
  file: { id: string; name: string; kind: string; size: number } | null;
  questions: { prompt: string; options: string[]; answer?: number }[];
  results: Result[];
}
export interface Pupil {
  uid: string;
  name: string;
  avatar: string;
  label: string;
  joined: number;
}
export type Cell = { state: "score"; score: number } | { state: "waiting" | "missing" | "open" | "before" };

export const mean = (a: number[]) => (a.length ? Math.round(a.reduce((s, n) => s + n, 0) / a.length) : null);
const LOW = 60;

export function cellFor(task: Task, pupil: Pupil, now: number): Cell {
  const r = task.results.find((x) => x.uid === pupil.uid);
  if (r) return r.score === null ? { state: "waiting" } : { state: "score", score: r.score };
  if (task.due && task.due < now) return { state: task.due > pupil.joined ? "missing" : "before" };
  return { state: "open" };
}

export function study(items: Task[], roster: Pupil[], now: number) {
  const work = items.filter((t) => t.kind !== "material").sort((a, b) => a.at - b.at);
  const pupils = roster
    .map((p) => {
      const cells = work.map((t) => cellFor(t, p, now));
      const marks = work.flatMap((t) => {
        const r = t.results.find((x) => x.uid === p.uid);
        return r && r.score !== null ? [{ score: r.score, at: r.at, title: t.title }] : [];
      });
      const scores = marks.map((m) => m.score);
      const score = mean(scores);
      const missing = work.filter((_, i) => cells[i].state === "missing");
      // Two marks each side is the least that can show a direction.
      const n = Math.min(3, Math.floor(scores.length / 2));
      const change = n >= 2 ? mean(scores.slice(-n))! - mean(scores.slice(-2 * n, -n))! : null;
      const reasons: string[] = [];
      if (score !== null && score < LOW) reasons.push(`average is ${score}%`);
      if (missing.length) reasons.push(`${missing.length} missing`);
      if (change !== null && change <= -15) reasons.push(`marks fell by ${-change} points`);
      return { ...p, cells, marks, score, missing, change, reasons, done: cells.filter((c) => c.state === "score" || c.state === "waiting").length };
    })
    .sort((a, b) => (a.label || a.name).localeCompare(b.label || b.name, "en", { numeric: true }));
  const byTopic = new Map<string, Task[]>();
  for (const t of work) if (t.topic) byTopic.set(t.topic, [...(byTopic.get(t.topic) ?? []), t]);
  const topics = [...byTopic]
    .flatMap(([topic, tasks]) => {
      const score = mean(tasks.flatMap((t) => t.results.flatMap((r) => (r.score === null ? [] : [r.score]))));
      return score === null ? [] : [{ topic, score, tasks: tasks.length }];
    })
    .sort((a, b) => a.score - b.score);
  return {
    work,
    pupils,
    topics,
    average: mean(pupils.flatMap((p) => (p.score === null ? [] : [p.score]))),
    support: pupils.filter((p) => p.reasons.length),
    toMark: work.reduce((n, t) => n + t.results.filter((r) => r.score === null).length, 0),
  };
}

/** How many people chose each answer, so a teacher sees which question to teach again. */
export function questionStats(task: Task) {
  const done = task.results.filter((r) => r.answers.length === task.questions.length);
  return task.questions.map((q, i) => {
    const picks = q.options.map((_, o) => done.filter((r) => r.answers[i] === o).length);
    return { ...q, picks, right: done.length && q.answer !== undefined ? Math.round((100 * picks[q.answer]) / done.length) : null };
  });
}
export const cellText = (c: Cell) => (c.state === "score" ? `${c.score}` : { waiting: "To mark", missing: "Missing", open: "", before: "" }[c.state]);
