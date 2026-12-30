import { gradeFromPct, type WaecGrade } from "./cutoffs.ts";
import { dueAt, score, type Paper } from "./studio.ts";
import { subjectById } from "./subjects.ts";
import type { Attempt, Card, Profile, Topic } from "./types.ts";

export interface ReadinessSummary {
  /** 0–100 deterministic readiness percentage */
  readinessPct: number;
  /** True when the student has at least one scored topic, attempt, or finished exam paper */
  hasEvidence: boolean;
  /** Projected WAEC grade derived from readinessPct */
  projectedGrade: WaecGrade;
  /** Lowest-performing subject (falls back to 'hard' feeling or first profile subject) */
  weakestSubject: { id: string; name: string; pct: number | null } | null;
  /** Lowest-mastery topic (preferring weakestSubject) */
  weakestTopic: { id: string; title: string; subjectId: string; mastery: number | null } | null;
  /** Unfixed missed attempts currently due for SRS review */
  dueMistakes: number;
  /** Flashcards currently due for review */
  dueCards: number;
  /** Topics with mastery >= 0.8 */
  masteredTopics: number;
  totalTopics: number;
}

/**
 * Pure deterministic calculation of a learner's exam readiness from local vault records.
 * Zero network calls; safe for empty/new profiles.
 */
export function computeReadiness(
  profile: Pick<Profile, "subjects" | "programme" | "feelings" | "goal">,
  topics: Array<Pick<Topic, "title" | "subjectId" | "mastery" | "asked"> & { id: string }>,
  attempts: Array<Pick<Attempt, "topicId" | "answer" | "chosen" | "at" | "fixed" | "reviewAt">>,
  cards: Array<Pick<Card, "due">>,
  papers: Array<Pick<Paper, "subject" | "questions" | "answers" | "finished">>,
  now = Date.now(),
): ReadinessSummary {
  const dueMistakes = attempts.filter(
    (a) => !a.fixed && a.chosen !== a.answer && dueAt(a as Attempt) <= now,
  ).length;
  const dueCards = cards.filter((c) => c.due <= now).length;

  const studiedTopics = topics.filter((t) => t.mastery !== null && Number.isFinite(t.mastery));
  const masteredTopics = studiedTopics.filter((t) => (t.mastery ?? 0) >= 0.8).length;
  const finishedPapers = papers.filter((p) => Boolean(p.finished) && p.questions.length > 0);

  // Per-subject evidence aggregation
  const topicSubject = new Map<string, string>();
  for (const t of topics) topicSubject.set(t.id, t.subjectId);

  const subjectScores = new Map<string, { weighted: number; weight: number }>();
  const addSubject = (subjectId: string, pct: number, weight: number) => {
    if (!subjectId || !Number.isFinite(pct) || weight <= 0) return;
    const prev = subjectScores.get(subjectId) ?? { weighted: 0, weight: 0 };
    prev.weighted += Math.max(0, Math.min(100, pct)) * weight;
    prev.weight += weight;
    subjectScores.set(subjectId, prev);
  };

  for (const t of studiedTopics) addSubject(t.subjectId, (t.mastery ?? 0) * 100, 1.5);
  for (const p of finishedPapers) addSubject(p.subject, score(p as Paper), 2.5);

  const attemptBySub = new Map<string, { right: number; total: number }>();
  let totalRight = 0;
  let scoredAttempts = 0;
  for (const a of attempts) {
    if (a.chosen < 0 && a.fixed) continue;
    scoredAttempts += 1;
    if (a.chosen === a.answer) totalRight += 1;
    const sub = topicSubject.get(a.topicId);
    if (!sub) continue;
    const cur = attemptBySub.get(sub) ?? { right: 0, total: 0 };
    cur.total += 1;
    if (a.chosen === a.answer) cur.right += 1;
    attemptBySub.set(sub, cur);
  }
  for (const [sub, { right, total }] of attemptBySub) {
    if (total > 0) addSubject(sub, (100 * right) / total, Math.min(2, total / 5));
  }

  // Overall weighted readiness across signals
  let sum = 0;
  let weight = 0;
  if (studiedTopics.length > 0) {
    const avgTopic = studiedTopics.reduce((acc, t) => acc + (t.mastery ?? 0) * 100, 0) / studiedTopics.length;
    sum += avgTopic * 0.4;
    weight += 0.4;
  }
  if (finishedPapers.length > 0) {
    const avgPaper = finishedPapers.reduce((acc, p) => acc + score(p as Paper), 0) / finishedPapers.length;
    sum += avgPaper * 0.4;
    weight += 0.4;
  }
  if (scoredAttempts > 0) {
    const avgAttempt = (100 * totalRight) / scoredAttempts;
    sum += avgAttempt * 0.2;
    weight += 0.2;
  }

  const hasEvidence = weight > 0;
  const rawPct = hasEvidence ? sum / weight : 0;
  const triagePenalty = hasEvidence ? Math.min(8, dueMistakes * 1.5) : 0;
  const readinessPct = hasEvidence ? Math.round(Math.max(0, Math.min(100, rawPct - triagePenalty))) : 0;
  const projectedGrade = gradeFromPct(readinessPct).label;

  // Identify weakest subject
  let weakestSubject: ReadinessSummary["weakestSubject"] = null;
  if (subjectScores.size > 0) {
    const ranked = [...subjectScores.entries()]
      .map(([id, v]) => ({ id, pct: Math.round(v.weighted / v.weight) }))
      .sort((a, b) => a.pct - b.pct || a.id.localeCompare(b.id));
    const low = ranked[0];
    weakestSubject = { id: low.id, name: subjectById(low.id).name, pct: low.pct };
  } else {
    const hardSubject = profile.subjects.find((id) => profile.feelings[id] === "hard");
    const fallbackId = hardSubject ?? profile.subjects[0] ?? "core_maths";
    weakestSubject = { id: fallbackId, name: subjectById(fallbackId).name, pct: null };
  }

  // Identify weakest topic (prefer studied topic in weakestSubject, then any studied topic, then asked topic)
  const sortedStudied = [...studiedTopics].sort((a, b) => (a.mastery ?? 1) - (b.mastery ?? 1));
  const pickTopic =
    sortedStudied.find((t) => weakestSubject && t.subjectId === weakestSubject.id) ??
    sortedStudied[0] ??
    topics.find((t) => weakestSubject && t.subjectId === weakestSubject.id && t.asked) ??
    topics.find((t) => t.asked) ??
    topics.find((t) => weakestSubject && t.subjectId === weakestSubject.id) ??
    topics[0] ??
    null;

  const weakestTopic = pickTopic
    ? {
        id: pickTopic.id,
        title: pickTopic.title,
        subjectId: pickTopic.subjectId,
        mastery: pickTopic.mastery,
      }
    : null;

  return {
    readinessPct,
    hasEvidence,
    projectedGrade,
    weakestSubject,
    weakestTopic,
    dueMistakes,
    dueCards,
    masteredTopics,
    totalTopics: topics.length,
  };
}
