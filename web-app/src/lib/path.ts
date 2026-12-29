import type { Activity, Profile, Topic } from "./types";

export const DAY = 24 * 60 * 60 * 1000;
const REVIEW_DAYS = [1, 3, 7, 16, 30];

export type StepKind = "continue" | "review" | "repair" | "new";

export interface Step {
  kind: StepKind;
  topicId: string;
  title: string;
  subjectId: string;
  /** Shown to the student, so it must only use facts we hold */
  reason: string;
  minutes: number;
}

export type TopicEntry = Topic & { id: string };

/** Local calendar day, so a late night session counts for the day the student is living in. */
export function dayKey(at: number | Date = Date.now()): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const midnight = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((midnight(toKey).getTime() - midnight(fromKey).getTime()) / DAY);
}

export function daysToExam(profile: Pick<Profile, "examDate">, now = Date.now()): number | null {
  if (!profile.examDate) return null;
  const days = daysBetween(dayKey(now), profile.examDate);
  return days >= 0 ? days : null;
}

function ago(at: number, now: number): string {
  const days = daysBetween(dayKey(at), dayKey(now));
  return days <= 0 ? "earlier today" : days === 1 ? "yesterday" : `${days} days ago`;
}

const FEELING_RANK = { hard: 0, okay: 1, good: 2 };

/** Every topic that needs something, most useful first. */
export function buildPath(profile: Profile, topics: TopicEntry[], subjectName: (id: string) => string, now = Date.now()): Step[] {
  const step = (t: TopicEntry, kind: StepKind, reason: string, minutes: number): Step => ({
    kind,
    topicId: t.id,
    title: t.title,
    subjectId: t.subjectId,
    reason,
    minutes,
  });

  const started = topics
    .filter((t) => t.stage !== null)
    .sort((a, b) => (b.lastStudied ?? 0) - (a.lastStudied ?? 0))
    .map((t) => step(t, "continue", "You stopped partway through this one.", 10));

  const due = topics
    .filter((t) => t.stage === null && t.mastery !== null && (t.nextReview ?? Infinity) <= now)
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0) || (a.nextReview ?? 0) - (b.nextReview ?? 0))
    .map((t) => {
      const score = t.lastScore;
      const weak = (t.mastery ?? 0) < 0.6;
      if (weak && score) {
        return step(t, "repair", `You got ${score.right} of ${score.total} last time. Worth another go.`, 15);
      }
      return step(t, "review", `You checked this ${ago(t.lastStudied ?? now, now)}. A quick check keeps it fresh.`, 5);
    });

  const rank = (t: TopicEntry) => (t.asked ? -1 : FEELING_RANK[profile.feelings[t.subjectId] ?? "okay"]);
  const fresh = topics
    .filter((t) => t.stage === null && t.mastery === null)
    .sort((a, b) => rank(a) - rank(b) || a.createdAt - b.createdAt || a.order - b.order)
    .map((t) => {
      const reason = t.asked
        ? "You told us this is what you find hardest."
        : t.materialId
          ? "Next in the notes you added."
          : profile.feelings[t.subjectId] === "hard"
            ? `You said ${subjectName(t.subjectId)} feels hard.`
            : `Next for ${subjectName(t.subjectId)}.`;
      return step(t, "new", reason, 15);
    });

  return [...started, ...due, ...fresh];
}

/** Splits the path into what fits in the student's day and what comes after. */
export function splitToday(path: Step[], minutesPerDay: number, doneMinutes = 0): { today: Step[]; later: Step[] } {
  let left = minutesPerDay - doneMinutes;
  let cut = 0;
  while (cut < path.length && left > 0) left -= path[cut++].minutes;
  return { today: path.slice(0, cut), later: path.slice(cut) };
}

/** What a finished check does to a topic. */
export function afterCheck(topic: Topic, right: number, total: number, now = Date.now()): Topic {
  const score = total > 0 ? right / total : 0;
  const mastery = topic.mastery === null ? score : 0.35 * topic.mastery + 0.65 * score;
  const level = score >= 0.8 ? Math.min(topic.level + 1, REVIEW_DAYS.length) : score >= 0.6 ? topic.level : 0;
  const days = REVIEW_DAYS[Math.max(0, level - 1)];
  return {
    ...topic,
    stage: null,
    mastery,
    level,
    lastScore: { right, total },
    lastStudied: now,
    nextReview: startOfDay(now + days * DAY),
  };
}

export const startOfDay = (at: number) => midnight(dayKey(at)).getTime();

export function afterCard(level: number, knew: boolean, now = Date.now()): { level: number; due: number } {
  if (!knew) return { level: 0, due: now };
  const next = Math.min(level + 1, REVIEW_DAYS.length);
  return { level: next, due: startOfDay(now + REVIEW_DAYS[next - 1] * DAY) };
}

/** Days in a row with at least a minute of study. Today not being done yet does not break it. */
export function streak(activity: Record<string, Activity>, now = Date.now()): number {
  const did = (key: string) => (activity[key]?.seconds ?? 0) >= 60;
  const d = midnight(dayKey(now));
  if (!did(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (did(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Only the pages a topic covers, or the start of the notes when pages are unknown. */
export function excerpt(text: string, pages: number[], max = 24_000): string {
  if (pages.length) {
    const wanted = new Set(pages);
    const picked = text
      .split(/(?=\[Page \d+\])/)
      .filter((part) => wanted.has(Number(part.match(/^\[Page (\d+)\]/)?.[1])))
      .join("\n")
      .trim();
    if (picked) return picked.slice(0, max);
  }
  return text.slice(0, max);
}
