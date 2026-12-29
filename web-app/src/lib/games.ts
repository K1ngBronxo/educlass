import type { Question } from "./types";

type Random = () => number;

export function shuffle<T>(list: readonly T[], random: Random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The same question can be answered on several days. A game shows it once. */
export function distinct<Q extends Question>(questions: Q[]): Q[] {
  const seen = new Set<string>();
  return questions.filter((q) => !seen.has(q.prompt) && Boolean(seen.add(q.prompt)));
}

export interface Claim {
  question: Question;
  shown: number;
  isTrue: boolean;
}

/** Questions with one answer already filled in. About half are right. */
export function claims(questions: Question[], count: number, random: Random = Math.random): Claim[] {
  return shuffle(distinct(questions), random)
    .slice(0, count)
    .map((question) => {
      const isTrue = random() < 0.5;
      const wrong = question.options.map((_, i) => i).filter((i) => i !== question.answer);
      return { question, isTrue, shown: isTrue ? question.answer : wrong[Math.floor(random() * wrong.length)] };
    });
}

export interface Pair {
  id: string;
  front: string;
  back: string;
}

/** Pairs where no two sides read the same, so every card has exactly one partner. */
export function pairs(cards: Pair[], count: number, random: Random = Math.random): Pair[] {
  const seen = new Set<string>();
  const out: Pair[] = [];
  for (const { id, front, back } of shuffle(cards, random)) {
    if (seen.has(front) || seen.has(back)) continue;
    seen.add(front).add(back);
    out.push({ id, front, back });
    if (out.length === count) break;
  }
  return out;
}

export const ENOUGH = { questions: 4, pairs: 4 };
