import type { Need, Role, StudyTime, Style, Worry } from "./types";

// What a student can tell us about themselves, and the plain sums we do with it.

export const ROLES: { id: Role; label: string; note: string }[] = [
  { id: "student", label: "A student", note: "I am the one studying" },
  { id: "parent", label: "A parent or guardian", note: "I am setting this up for my child" },
  { id: "teacher", label: "A teacher", note: "I want to prepare lessons with it" },
  { id: "other", label: "Someone else", note: "Private candidate, or just looking" },
];

export const NEEDS: { id: Need; label: string; note: string }[] = [
  { id: "test", label: "A test is coming up", note: "Mid-term, end of term or mock" },
  { id: "grades", label: "Better grades", note: "Get on top of schoolwork" },
  { id: "wassce", label: "My final exams", note: "WASSCE, or your technical certificate" },
];

/** `answer` has to stay true of the app: it is the promise we make back. */
export const WORRIES: { id: Worry; label: string; answer: string }[] = [
  { id: "unknown", label: "Not knowing what will come up", answer: "Lessons follow your own notes, so you practise what your teacher taught." },
  { id: "much", label: "There is too much to cover", answer: "Notes are split into topics, and each day shows only what fits." },
  { id: "apply", label: "Understanding it, but not being able to use it", answer: "Every lesson has a problem to solve, with hints before answers." },
  { id: "forget", label: "Forgetting things fast", answer: "Topics come back for a quick check after 1, 3, 7, 16 and 30 days." },
  { id: "panic", label: "Panicking in the exam hall", answer: "A short check ends every lesson, so questions stop feeling strange." },
];

export const STYLES: { id: Style; name: string; line: string; sample: string }[] = [
  { id: "calm", name: "Ama", line: "Calm and patient. Takes it slowly.", sample: "No rush. Look at the first line only. What do you notice?" },
  { id: "clear", name: "Kofi", line: "Clear and to the point.", sample: "Two steps. Find the gradient, then set it to zero. Try step one." },
  { id: "lively", name: "Esi", line: "Upbeat. Keeps it fun.", sample: "You have 20 cedis and three hungry friends. How much kenkey each? Go!" },
];

/** WASSCE grades from C6 up, with the marks WAEC gives them. */
export const GRADES: { id: string; name: string; from: number; to: number }[] = [
  { id: "C6", name: "Credit", from: 50, to: 54 },
  { id: "C5", name: "Credit", from: 55, to: 59 },
  { id: "C4", name: "Credit", from: 60, to: 64 },
  { id: "B3", name: "Good", from: 65, to: 69 },
  { id: "B2", name: "Very good", from: 70, to: 74 },
  { id: "A1", name: "Excellent", from: 75, to: 100 },
];
export const gradeById = (id: string) => GRADES.find((g) => g.id === id) ?? GRADES[0];

export const TIMES: { id: StudyTime; label: string; hours: string }[] = [
  { id: "dawn", label: "Before school", hours: "5 to 7 am" },
  { id: "morning", label: "In the morning", hours: "8 to 11 am" },
  { id: "midday", label: "Around midday", hours: "12 to 2 pm" },
  { id: "afternoon", label: "After school", hours: "3 to 5 pm" },
  { id: "evening", label: "In the evening", hours: "6 to 8 pm" },
  { id: "night", label: "At night", hours: "9 to 11 pm" },
];

const STRESS = ["Calm", "Mostly fine", "A bit nervous", "Worried", "Panicking"];
export const stressLevel = (v: number) => Math.max(0, Math.min(4, Math.floor(v / 20)));
export const stressWord = (v: number) => STRESS[stressLevel(v)];

export const MINUTES = [15, 30, 45, 60];

/** Closer exams need longer days. With months to go, a short habit is easier to keep. */
export const suggestMinutes = (days: number | null) => (days === null || days > 60 ? 30 : days > 14 ? 45 : 60);

/** Study time between now and the exam, rounded down so we never promise more than there is. */
export function studyTime(days: number, minutes: number): string {
  const total = Math.max(1, days) * minutes;
  if (total < 60) return `${total} minutes`;
  const hours = Math.floor(total / 60);
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}
