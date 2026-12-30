import { bloodExtractAiExcerpt } from "./blood-wasm.ts";

type Message = { role: "student" | "tutor"; text: string };
/** Keep recent instructions intact and retrieve relevant excerpts from older turns.
 * The full transcript stays in the student's vault. */
export function compactHistory(input: Message[]) {
  const turns = input.slice(-40).map(({ role, text }) => ({ role, text: text.slice(0, 6000) }));
  const last = turns.at(-1);
  if (!last || turns.length <= 6 || turns.reduce((sum, m) => sum + m.text.length, 0) <= 16000) return turns;
  const recent = turns.slice(-6);
  const seen = new Set(recent.map((m) => m.role + "\n" + m.text));
  const older: Message[] = [];
  let budget = 4500;
  for (let i = turns.length - 7; i >= 0 && budget > 100; i--) {
    const { role, text } = turns[i];
    const key = role + "\n" + text;
    if (seen.has(key)) continue;
    seen.add(key);
    const cap = Math.min(750, budget);
    const excerpt = text.length <= cap ? text : bloodExtractAiExcerpt(text, last.text, cap) || text.slice(0, cap);
    older.push({ role, text: excerpt });
    budget -= excerpt.length;
  }
  return [...older.reverse(), ...recent];
}
