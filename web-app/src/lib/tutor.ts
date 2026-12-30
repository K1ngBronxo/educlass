"use client";

import { compactHistory } from "./compact-history";
import { excerpt } from "./path";
import { problemText, TutorProblem } from "./problem";
import type { FoundTopic } from "./clean";
import { BLANK_PROFILE } from "./session";
import { subjectById } from "./subjects";
import type { ChatMessage, Question, Stage, Topic, TutorContext } from "./types";
import { newId, vault } from "./vault";

export interface PhotoFile {
  data: string;
  mimeType: string;
}

const OFFLINE = "You seem to be offline. Your work is saved, so try again when you are connected.";

export { problemText, TutorProblem };

async function post(url: string, body: object, signal?: AbortSignal): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new TutorProblem(OFFLINE);
  }
  if (res.ok) return res;
  const problem = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new TutorProblem(problem?.error ?? "The tutor could not answer just now. Try again.");
}

const ask = async <T>(task: string, body: object, signal?: AbortSignal): Promise<T> =>
  (await post("/api/ai", { task, ...body }, signal)).json() as Promise<T>;

/** Everything the tutor should know before it says anything. */
export function contextFor(topicId?: string): TutorContext {
  const p = { ...BLANK_PROFILE, ...vault.get("profile", "me") };
  const ctx: TutorContext = {
    profile: {
      name: p.name,
      role: p.role,
      age: p.age,
      need: p.need,
      stress: p.stress,
      worry: p.worry,
      goal: p.goal,
      style: p.style,
      form: p.form,
      programme: p.programme,
      subjects: p.subjects,
      feelings: p.feelings,
      examDate: p.examDate,
      struggles: p.struggles,
      notes: Array.isArray(p.notes) ? p.notes.map((n) => n?.text).filter(Boolean) : [],
    },
  };
  const topic = topicId ? vault.get("topic", topicId) : undefined;
  if (topic) {
    ctx.topic = {
      title: topic.title,
      summary: topic.summary,
      subject: subjectById(topic.subjectId).name,
      mastery: topic.mastery,
      missed: vault
        .all("attempt")
        .filter((a) => a.topicId === topicId && a.chosen !== a.answer && !a.fixed)
        .sort((a, b) => b.at - a.at)
        .slice(0, 5)
        .map((a) => a.prompt),
    };
    const material = topic.materialId ? vault.get("material", topic.materialId) : undefined;
    if (material) ctx.material = { title: material.title, text: excerpt(material.text, topic.pages) };
  }
  return ctx;
}

export const READY = "[[ready]]";

/** Removes the stage marker, including a half-arrived one at the end of a stream. */
export function visibleText(text: string): string {
  return text.replaceAll(READY, "").replace(/\[\[?r?e?a?d?y?\]?$/, "").trimEnd();
}

export async function streamTutor(
  opts: {
    messages: ChatMessage[];
    topicId?: string;
    stage?: Stage;
    photos?: PhotoFile[];
    format?: "text" | "visual";
    signal: AbortSignal;
  },
  onText: (text: string) => void,
): Promise<string> {
  const res = await post(
    "/api/tutor",
    {
      messages: compactHistory(opts.messages),
      stage: opts.stage,
      format: opts.format ?? "text",
      photos: opts.photos,
      context: contextFor(opts.topicId),
    },
    opts.signal,
  );
  if (!res.body) throw new TutorProblem("No reply arrived. Your question is still here.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        text += decoder.decode();
        if (!text.trim()) throw new TutorProblem("No reply arrived. Your question is still here.");
        return text;
      }
      text += decoder.decode(value, { stream: true });
      onText(text);
    }
  } catch (err) {
    if (opts.signal.aborted || err instanceof TutorProblem) throw err;
    throw new TutorProblem("The connection dropped before the reply finished.");
  }
}

export const lessonTranscript = (messages: ChatMessage[]) =>
  messages.map((m) => `${m.role === "tutor" ? "Tutor" : "Student"}: ${visibleText(m.text)}`).join("\n\n").slice(-18_000);

export const readPages = (photos: PhotoFile[], firstPage: number, signal?: AbortSignal) =>
  ask<{ text: string }>("read", { photos, firstPage }, signal).then((r) => r.text);

export const getQuestions = (topicId: string, count: number, lesson = "", signal?: AbortSignal) =>
  ask<{ questions: Question[] }>("questions", { context: contextFor(topicId), count, lesson }, signal).then((r) => r.questions);

export const reflectOn = (topicId: string, lesson: string, results: string) =>
  ask<{ wentWell: string; nextFocus: string; remember: string }>("reflect", {
    context: contextFor(topicId),
    lesson,
    results,
  });

export async function makeCards(topicId: string) {
  const { cards } = await ask<{ cards: { front: string; back: string }[] }>("cards", { context: contextFor(topicId) });
  for (const c of cards) vault.put("card", newId(), { ...c, topicId, level: 0, due: Date.now() });
}

const blankTopic = (over: Pick<Topic, "title" | "summary" | "subjectId"> & Partial<Topic>): Topic => ({
  materialId: null,
  pages: [],
  order: 0,
  asked: false,
  stage: null,
  mastery: null,
  lastScore: null,
  level: 0,
  nextReview: null,
  lastStudied: null,
  createdAt: Date.now(),
  ...over,
});

export function addTopic(over: Parameters<typeof blankTopic>[0]): string {
  const id = newId();
  vault.put("topic", id, blankTopic(over));
  return id;
}

/** Splits a material into topics. Safe to run again after a failure. */
export async function findTopics(materialId: string): Promise<number> {
  const m = vault.get("material", materialId);
  if (!m) return 0;
  const { topics } = await ask<{ topics: FoundTopic[] }>("topics", {
    title: m.title,
    subjectId: m.subjectId,
    text: m.text,
  });
  if (!topics.length) throw new TutorProblem("We could not find anything to study in these notes.");
  if (!vault.get("material", materialId)) return 0; // deleted while we were reading it
  topics.forEach((t, order) =>
    addTopic({ title: t.title, summary: t.summary, pages: t.pages, subjectId: m.subjectId, materialId, order }),
  );
  vault.patch("material", materialId, { topicsReady: true });
  return topics.length;
}

/** First path for a student, from what they told us. */
export async function startPath(): Promise<number> {
  const { topics } = await ask<{ topics: FoundTopic[] }>("starter", { context: contextFor() });
  topics.forEach((t, order) =>
    addTopic({ title: t.title, summary: t.summary, subjectId: t.subjectId ?? "other", asked: t.asked, order }),
  );
  return topics.length;
}
