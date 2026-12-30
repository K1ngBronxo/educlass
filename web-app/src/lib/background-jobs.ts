"use client";

import type { ActiveExamSession } from "@/components/exam-guard";
import type { Question } from "./types";
import { distinct, shuffle } from "./games";
import {
  BackgroundJobStore,
  getSavedTabPath as rawGetSavedTabPath,
  loadPageDraft as rawLoadPageDraft,
  savePageDraft as rawSavePageDraft,
  saveTabPath as rawSaveTabPath,
  TAB_ROOTS,
  tabRootForPath,
  type BackgroundJob,
  type BackgroundJobStatus,
  type TabRoot,
} from "./session-saver";
import { call } from "./together";
import { getQuestions, makeCards, problemText, TutorProblem } from "./tutor";
import { newId, vault } from "./vault";

export { TAB_ROOTS, tabRootForPath, type BackgroundJob, type BackgroundJobStatus, type TabRoot };

const currentUid = () => vault.uid ?? "guest";

export const savePageDraft = <T>(key: string, data: T | null) => rawSavePageDraft(key, data, currentUid());
export const loadPageDraft = <T>(key: string) => rawLoadPageDraft<T>(key, currentUid());
export const saveTabPath = (pathname: string) => rawSaveTabPath(pathname, currentUid());
export const getSavedTabPath = (root: TabRoot) => rawGetSavedTabPath(root, currentUid());

class EduClassBackgroundJobs extends BackgroundJobStore {
  /** Starts a server-authoritative WASSCE/BECE or Custom Timed Quiz in the background and persists draft immediately on arrival. */
  startExamJob(opts: {
    id: "wassce-exam" | "custom-quiz";
    label: string;
    readyLabel: string;
    href: string;
    activeStorageKey: string;
    payload: Record<string, unknown>;
  }): Promise<ActiveExamSession | null> {
    return this.run<ActiveExamSession>({
      id: opts.id,
      label: opts.label,
      readyLabel: opts.readyLabel,
      href: opts.href,
      formatError: problemText,
      work: async () => {
        const res = await fetch("/api/exams", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(opts.payload),
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string } & ActiveExamSession;
        if (!res.ok) throw new TutorProblem(data.error || "Could not generate paper. Try again.");
        // Persist draft immediately outside React so even if the user is on another tab, the session is saved!
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem(
              opts.activeStorageKey,
              JSON.stringify({
                sessionId: data.sessionId,
                sealedToken: data.sealedToken,
                mcqAnswers: {},
                writtenAnswers: {},
              }),
            );
          } catch {}
        }
        return { result: data };
      },
    });
  }

  /** Generates a multiplayer Live Quiz in the background so leaving /app/quiz doesn't drop the lobby code. */
  startLiveQuizJob(opts: {
    topicId: string;
    title: string;
    name: string;
    count?: number;
    group?: string | null;
  }): Promise<{ code: string; title: string; group?: string | null } | null> {
    const count = opts.count ?? 6;
    return this.run({
      id: "live-quiz",
      label: `Writing live quiz on ${opts.title}…`,
      readyLabel: `Live quiz "${opts.title}" is ready`,
      href: "/app/quiz",
      formatError: problemText,
      work: async () => {
        let questions: Question[];
        try {
          questions = await getQuestions(opts.topicId, count);
        } catch (err) {
          questions = shuffle(distinct(vault.all("attempt").filter((a) => a.topicId === opts.topicId))).slice(0, count);
          if (questions.length < 3) throw err;
        }
        const { code } = await call<{ code: string }>("makeQuiz", {
          name: opts.name,
          title: opts.title,
          questions: questions.map(({ prompt, options, answer, explanation }) => ({
            prompt,
            options,
            answer,
            explanation,
          })),
        });
        const res = { code, title: opts.title, group: opts.group };
        savePageDraft("live-quiz-ready", res);
        return {
          result: res,
          href: `/app/quiz/${code}`,
          readyLabel: `Live quiz "${opts.title}" ready (code ${code})`,
        };
      },
    });
  }

  /** Generates flashcards in the background and saves directly into vault. */
  startFlashcardsJob(topicId: string, title: string): Promise<{ topicId: string; title: string } | null> {
    return this.run({
      id: "flashcards",
      label: `Making flashcards for ${title}…`,
      readyLabel: `Flashcards for "${title}" are ready`,
      href: "/app/practice/cards",
      formatError: problemText,
      work: async () => {
        await makeCards(topicId);
        return { result: { topicId, title } };
      },
    });
  }

  /** Generates a QuickGameSet in the background and writes questions/cards directly into vault. */
  startGameSetJob(opts: {
    gameId: string;
    topicId: string;
    title: string;
    kind: "questions" | "cards";
  }): Promise<boolean | null> {
    return this.run({
      id: `game-set:${opts.gameId}`,
      label: `Generating ${opts.title} game set…`,
      readyLabel: `${opts.title} game is ready`,
      href: `/app/practice/play/${opts.gameId}`,
      formatError: problemText,
      work: async () => {
        if (opts.kind === "cards") {
          await makeCards(opts.topicId);
        } else {
          const qs = await getQuestions(opts.topicId, 8);
          const now = Date.now();
          for (const q of qs) {
            vault.put("attempt", newId(), { ...q, topicId: opts.topicId, chosen: -1, at: now, fixed: true });
          }
        }
        return { result: true };
      },
    });
  }

  /** Generates Lesson Check questions in the background without aborting on tab switch, and caches them in sessionStorage. */
  startLessonCheckJob(opts: {
    topicId: string;
    topicTitle: string;
    quick: boolean;
    lesson: string;
  }): Promise<Question[] | null> {
    const draftKey = `lesson-check:${opts.topicId}:${opts.quick ? "q" : "f"}`;
    const href = `/app/learn/${opts.topicId}${opts.quick ? "?check=1" : ""}`;
    return this.run<Question[]>({
      id: draftKey,
      label: `Writing check questions for ${opts.topicTitle}…`,
      readyLabel: `Check questions for "${opts.topicTitle}" are ready`,
      href,
      formatError: problemText,
      work: async () => {
        const questions = await getQuestions(opts.topicId, opts.quick ? 4 : 5, opts.lesson);
        savePageDraft(draftKey, { questions, at: Date.now() });
        return { result: questions };
      },
    });
  }
}

export const backgroundJobs = new EduClassBackgroundJobs();
