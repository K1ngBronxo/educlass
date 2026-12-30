import type { Attempt, Question } from "./types";
const DAY = 86400000;
export const dueAt = (a: Attempt) => a.reviewAt ?? a.at + DAY;
export function revisit(a: Attempt, correct: boolean, now: number) {
  const level = correct ? (a.reviewLevel ?? 0) + 1 : 0;
  return { reviewLevel: level, reviewAt: now + ([1, 3, 7, 14][level] ?? 14) * DAY, fixed: level >= 4 };
}
export interface Paper {
  subject: string;
  exam: string;
  topicId: string;
  questions: Question[];
  answers: number[];
  theory: string;
  response: string;
  until: number;
  finished?: number;
  feedback?: string;
}
export const score = (p: Paper) =>
  Math.round((100 * p.questions.filter((q, i) => p.answers[i] === q.answer).length) / p.questions.length);
export const grade = (pct: number) => {
  const safe = Math.max(0, Number.isFinite(pct) ? pct : 0);
  return ["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"][[75, 70, 65, 60, 55, 50, 45, 40, 0].findIndex((n) => safe >= n)];
};
export function aggregate(core: number[], electives: number[]) {
  if (core.length !== 3 || electives.length < 3 || [...core, ...electives].some((n) => !Number.isInteger(n) || n < 1 || n > 9))
    return null;
  return [
    ...core,
    ...electives
      .slice()
      .sort((a, b) => a - b)
      .slice(0, 3),
  ].reduce((a, b) => a + b, 0);
}
export function circuit(v: number, a: number, b: number, parallel: boolean) {
  const resistance = parallel ? 1 / (1 / a + 1 / b) : a + b;
  return { resistance, current: v / resistance, power: (v * v) / resistance };
}
