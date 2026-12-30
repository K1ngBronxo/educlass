import { topics } from "../../data/curriculum-topics.ts";
import { searchTerms, subjectById, curriculumIds } from "../subjects.ts";
import { buildIndex, matchIndex } from "../resource-index.ts";

const entries = Object.entries(topics).flatMap(([id, labels]) => {
  const [subject, year, kind] = id.split(":");
  return kind === "learner" ? labels.map((label) => ({ subject, year, label, terms: searchTerms(label) })) : [];
});
const index = buildIndex(entries.map((row) => row.terms));
const ignore = new Set(
  "about please explain teach question could would should where which there their these those today understand examples studying example solve".split(
    " ",
  ),
);

// Only include existing public topic headings. User text is never interpolated into system instructions.
export function curriculumContext(question: string, subjects: string[], form: string) {
  const words = [...new Set(searchTerms(question).filter((w) => w.length >= 5 && !ignore.has(w)))].slice(0, 4);
  if (!words.length) return "";
  const scores = matchIndex(index, words);
  const mine = new Set(curriculumIds(subjects));
  const year = form.match(/\b[123]\b/)?.[0];
  const choices = entries
    .filter((r, i) => scores[i] === words.length && (!mine.size || mine.has(r.subject)))
    .sort((a, b) => Number(b.year === year) - Number(a.year === year) || a.terms.length - b.terms.length);
  if (!choices.length || choices.length > 8) return "";
  const labels = choices.slice(0, 2).map((r) => subjectById(r.subject).name + " (Year " + r.year + ") — " + r.label);
  return "\nPossible Ghana curriculum headings, only if relevant to the question: " + labels.join("; ");
}
