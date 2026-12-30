export type AITaskKind =
  | "exam"
  | "quiz"
  | "grading"
  | "flashcards"
  | "questions"
  | "live-quiz"
  | "game"
  | "studio"
  | "notes";

export const STAGE_STEPS: Record<AITaskKind, string[]> = {
  exam: [
    "Connecting to warm AI examiner…",
    "Sampling Ghana syllabus strands…",
    "Writing exam questions in parallel…",
    "Verifying options & sealing server timer…",
  ],
  quiz: [
    "Reading your topic & study notes…",
    "Building custom timed questions…",
    "Checking marking rubrics…",
    "Locking server timer & finalizing…",
  ],
  grading: [
    "Checking objective answers…",
    "Reading your written responses…",
    "Applying WAEC marking scheme…",
    "Preparing detailed feedback & grade…",
  ],
  flashcards: [
    "Extracting key definitions & rules…",
    "Writing active-recall flashcards…",
    "Saving deck to your Practice vault…",
  ],
  questions: [
    "Reviewing topic key concepts…",
    "Drafting practice questions…",
    "Double-checking answers & explanations…",
  ],
  "live-quiz": [
    "Writing live multiplayer questions…",
    "Shuffling answer choices…",
    "Opening live quiz lobby & PIN…",
  ],
  game: [
    "Picking fresh revision concepts…",
    "Building your quick game deck…",
    "Shuffling cards & starting…",
  ],
  studio: [
    "Connecting to Gemini Helium…",
    "Tailoring response to your subjects…",
    "Formatting clear study output…",
  ],
  notes: [
    "Reading your uploaded pages…",
    "Identifying key study topics…",
    "Organizing your Library path…",
  ],
};

export const EXPECTED_MS: Record<AITaskKind, number> = {
  exam: 7500,
  quiz: 6500,
  grading: 5500,
  flashcards: 5000,
  questions: 5000,
  "live-quiz": 5500,
  game: 5000,
  studio: 4500,
  notes: 6500,
};

/** Smooth asymptotic progress percentage (6% -> 95%) that stays continuous across page switches via `startedAt`. */
export function computeProgressPct(elapsedMs: number, expectedMs = 6000): number {
  const safeElapsed = Math.max(0, elapsedMs);
  const safeExpected = Math.max(1000, expectedMs);
  // Smooth exponential approach to 95%: hits ~63% at 1x expectedMs, ~84% at 2x, caps at 95% until finished.
  const ratio = 1 - Math.exp(-(safeElapsed / safeExpected) * 1.15);
  return Math.max(6, Math.min(95, Math.round(6 + ratio * 89)));
}

export function stageCaptionFor(kind: AITaskKind, pct: number): string {
  const steps = STAGE_STEPS[kind] ?? STAGE_STEPS.studio;
  const clamped = Math.max(0, Math.min(95, pct));
  const idx = Math.min(steps.length - 1, Math.floor((clamped / 96) * steps.length));
  return steps[idx];
}

export function taskKindForJobId(jobId: string): AITaskKind {
  if (jobId === "wassce-exam") return "exam";
  if (jobId === "custom-quiz") return "quiz";
  if (jobId === "live-quiz") return "live-quiz";
  if (jobId === "flashcards") return "flashcards";
  if (jobId.startsWith("game-set:")) return "game";
  if (jobId.startsWith("lesson-check:")) return "questions";
  return "studio";
}
