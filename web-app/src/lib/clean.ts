import type { Question } from "./types";

// The model is asked for a strict shape, but nothing reaches a student unchecked.

type Loose = Record<string, unknown>;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const rows = (raw: unknown, field: string): Loose[] => {
  const v = (raw as Loose | null)?.[field];
  return Array.isArray(v) ? v.filter((x): x is Loose => Boolean(x) && typeof x === "object") : [];
};

export function cleanQuestions(raw: unknown): Question[] {
  return rows(raw, "questions").flatMap((q) => {
    const options = (Array.isArray(q.options) ? q.options : []).map((o) => text(o, 400));
    const answer = q.answer;
    const ok =
      text(q.prompt, 2000) &&
      options.length === 4 &&
      options.every(Boolean) &&
      new Set(options).size === 4 &&
      typeof answer === "number" &&
      Number.isInteger(answer) &&
      answer >= 0 &&
      answer < 4;
    return ok
      ? [{ prompt: text(q.prompt, 2000), options, answer: answer as number, explanation: text(q.explanation, 1200) }]
      : [];
  });
}

export interface FoundTopic {
  title: string;
  summary: string;
  subjectId?: string;
  pages: number[];
  asked: boolean;
}

export function cleanTopics(raw: unknown, allowedSubjects?: string[]): FoundTopic[] {
  const seen = new Set<string>();
  return rows(raw, "topics")
    .map((t) => ({
      title: text(t.title, 80),
      summary: text(t.summary, 240),
      subjectId: text(t.subjectId, 40) || undefined,
      pages: (Array.isArray(t.pages) ? t.pages : [])
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, 60),
      asked: t.asked === true,
    }))
    .filter((t) => {
      const key = `${t.subjectId ?? ""}|${t.title.toLowerCase()}`;
      if (!t.title || seen.has(key)) return false;
      if (allowedSubjects && !allowedSubjects.includes(t.subjectId ?? "")) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 12);
}

export function cleanCards(raw: unknown): { front: string; back: string }[] {
  return rows(raw, "cards")
    .map((c) => ({ front: text(c.front, 400), back: text(c.back, 600) }))
    .filter((c) => c.front && c.back)
    .slice(0, 20);
}

export function cleanReflection(raw: unknown) {
  const r = (raw ?? {}) as Loose;
  return { wentWell: text(r.wentWell, 300), nextFocus: text(r.nextFocus, 300), remember: text(r.remember, 220) };
}
