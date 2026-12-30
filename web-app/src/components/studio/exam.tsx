"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { backgroundJobs, loadPageDraft, savePageDraft } from "@/lib/background-jobs";
import { resources } from "@/lib/curriculum";
import { useProfile } from "@/lib/session";
import { grade } from "@/lib/studio";
import { bankLimit } from "@/lib/bank-coverage";
import { curriculumIds, subjectById } from "@/lib/subjects";
import { addTopic, problemText, TutorProblem } from "@/lib/tutor";
import { newId, useAll, vault } from "@/lib/vault";
import {
  ExamGuard,
  useExamGuard,
  type ActiveExamSession,
  type ExamDifficulty,
  type ExamHistoryItem,
  type ExamKind,
  type ExamMode,
  type GradedExamResult,
} from "../exam-guard";
import { AIProgressBar } from "../ai-progress";
import { GradualStudyText, StudyText } from "../study-text";
import { Button, Field, LinkButton, Problem, SelectField, TextArea } from "../ui";
import { Subject } from "./shared";

const ACTIVE_STORAGE_KEY = "educlass:active-wassce-exam";
const FORM_DRAFT_KEY = "wassce-exam-form";

interface ExamFormDraft {
  subject: string;
  exam: "wassce" | "bece";
  selectedStrand: string;
  customTopic: string;
  mode: ExamMode;
  difficulty: ExamDifficulty;
  count: number;
  timeSetting: "auto" | "custom";
  customMinutes: number;
}

interface SavedDraft {
  sessionId: string;
  sealedToken?: string;
  mcqAnswers: Record<string, number>;
  writtenAnswers: Record<string, string>;
}

async function examApi<T>(payload: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/exams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new TutorProblem(data.error || "Exam request failed. Try again.");
  return data;
}

function saveDraft(draft: SavedDraft | null) {
  try {
    if (!draft) sessionStorage.removeItem(ACTIVE_STORAGE_KEY);
    else sessionStorage.setItem(ACTIVE_STORAGE_KEY, JSON.stringify(draft));
  } catch {}
}

function loadDraft(): SavedDraft | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    if (!parsed.sessionId) return null;
    return {
      sessionId: parsed.sessionId,
      sealedToken: parsed.sealedToken,
      mcqAnswers: parsed.mcqAnswers ?? {},
      writtenAnswers: parsed.writtenAnswers ?? {},
    };
  } catch {
    return null;
  }
}

function syncAttemptsToVault(result: GradedExamResult) {
  const subjectName = subjectById(result.subject).name;
  const title = `${result.kind.toUpperCase()} · ${subjectName}${result.topic ? ` · ${result.topic}` : ""}`.slice(0, 80);
  const existingTopic = vault.all("topic").find((t) => t.subjectId === result.subject && t.title === title);
  const topicId =
    existingTopic?.id ??
    addTopic({
      subjectId: result.subject,
      title,
      summary: `${result.kind.toUpperCase()} practice on ${result.topic || subjectName}.`,
    });

  const now = result.submittedAt || Date.now();
  let mcqIndex = 0;
  for (const item of result.items) {
    if (item.type !== "mcq") continue;
    vault.put("attempt", `exam_${result.sessionId}_${mcqIndex++}`, {
      prompt: item.prompt,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation,
      chosen: item.chosen,
      topicId,
      at: now,
      fixed: item.correct,
    });
  }
  return topicId;
}

function TypedFeedback({ text }: { text: string }) {
  const [kick, setKick] = useState(true);
  useEffect(() => {
    setKick(false);
  }, []);
  return <GradualStudyText text={text} streaming={kick} startEmpty />;
}

export default function Exam() {
  const profile = useProfile();
  const savedTopics = useAll("topic");
  const bgJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<ActiveExamSession>("wassce-exam"),
    () => undefined,
  );

  // Setup state
  const [subject, setSubject] = useState(profile.subjects[0] || "core_maths");
  const [exam, setExam] = useState<"wassce" | "bece">("wassce");
  const [selectedStrand, setSelectedStrand] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [mode, setMode] = useState<ExamMode>("objectives");
  const [difficulty, setDifficulty] = useState<ExamDifficulty>("standard");
  const [count, setCount] = useState(10);
  const [timeSetting, setTimeSetting] = useState<"auto" | "custom">("auto");
  const [customMinutes, setCustomMinutes] = useState(25);
  const [formLoaded, setFormLoaded] = useState(false);

  // Runtime state
  const [active, setActive] = useState<ActiveExamSession | null>(null);
  const [result, setResult] = useState<GradedExamResult | null>(null);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [busy, setBusy] = useState("");
  const [issue, setIssue] = useState("");
  const [now, setNow] = useState(Date.now);
  const [history, setHistory] = useState<ExamHistoryItem[]>([]);
  const [noteSaved, setNoteSaved] = useState(false);
  const [cardsSaved, setCardsSaved] = useState(0);

  const submittingRef = useRef(false);
  const activeRef = useRef<ActiveExamSession | null>(null);
  const mcqRef = useRef(mcqAnswers);
  const writtenRef = useRef(writtenAnswers);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    mcqRef.current = mcqAnswers;
  }, [mcqAnswers]);
  useEffect(() => {
    writtenRef.current = writtenAnswers;
  }, [writtenAnswers]);

  // Curriculum + personal topics for selected subject
  const strandOptions = useMemo(() => {
    const ids = new Set(curriculumIds([subject]));
    const fromCurr = resources.filter((r) => ids.has(r.subject) && r.kind === "learner").flatMap((r) => r.topics);
    const fromVault = savedTopics.filter((t) => t.subjectId === subject).map((t) => t.title);
    return [...new Set([...fromCurr, ...fromVault])].slice(0, 60);
  }, [subject, savedTopics]);

  const loadHistory = useCallback(async () => {
    try {
      const data = await examApi<{ sessions: ExamHistoryItem[] }>({ action: "list", limit: 25 });
      setHistory(data.sessions.filter((s) => s.kind === "wassce" || s.kind === "bece"));
    } catch {
      // Non-fatal if offline or guest before first exam
    }
  }, []);

  // Restore saved setup draft + active exam session after navigation/reload + load server history
  useEffect(() => {
    void loadHistory();
    const savedForm = loadPageDraft<Partial<ExamFormDraft>>(FORM_DRAFT_KEY);
    if (savedForm) {
      if (savedForm.subject) setSubject(savedForm.subject);
      if (savedForm.exam === "wassce" || savedForm.exam === "bece") setExam(savedForm.exam);
      if (typeof savedForm.selectedStrand === "string") setSelectedStrand(savedForm.selectedStrand);
      if (typeof savedForm.customTopic === "string") setCustomTopic(savedForm.customTopic);
      if (savedForm.mode) setMode(savedForm.mode);
      if (savedForm.difficulty) setDifficulty(savedForm.difficulty);
      if (typeof savedForm.count === "number") setCount(savedForm.count);
      if (savedForm.timeSetting === "auto" || savedForm.timeSetting === "custom") setTimeSetting(savedForm.timeSetting);
      if (typeof savedForm.customMinutes === "number") setCustomMinutes(savedForm.customMinutes);
    }
    setFormLoaded(true);

    const draft = loadDraft();
    if (!draft) return;
    setBusy("Restoring your active exam…");
    void examApi<{ submitted: boolean; session?: ActiveExamSession; result?: GradedExamResult }>({
      action: "get",
      sessionId: draft.sessionId,
      sealedToken: draft.sealedToken,
    })
      .then((res) => {
        if (res.submitted && res.result) {
          saveDraft(null);
          setResult(res.result);
        } else if (res.session) {
          setActive(res.session);
          setMcqAnswers(draft.mcqAnswers);
          setWrittenAnswers(draft.writtenAnswers);
        } else {
          saveDraft(null);
        }
      })
      .catch(() => {
        saveDraft(null);
      })
      .finally(() => setBusy(""));
  }, [loadHistory]);

  // Persist exam setup form draft across navigation
  useEffect(() => {
    if (!formLoaded) return;
    savePageDraft<ExamFormDraft>(FORM_DRAFT_KEY, {
      subject,
      exam,
      selectedStrand,
      customTopic,
      mode,
      difficulty,
      count,
      timeSetting,
      customMinutes,
    });
  }, [formLoaded, subject, exam, selectedStrand, customTopic, mode, difficulty, count, timeSetting, customMinutes]);

  // Consume background paper generation the instant it finishes (even if user left and returned!)
  useEffect(() => {
    if (bgJob?.status === "ready" && bgJob.result) {
      setResult(null);
      setMcqAnswers({});
      setWrittenAnswers({});
      setIndex(0);
      setConfirmSubmit(false);
      setNow(Date.now());
      setActive(bgJob.result);
      backgroundJobs.clear("wassce-exam");
    } else if (bgJob?.status === "error" && bgJob.error) {
      setIssue(bgJob.error);
      backgroundJobs.clear("wassce-exam");
    }
  }, [bgJob]);

  // Persist draft answers on every change so page refresh preserves work
  useEffect(() => {
    if (!active) return;
    saveDraft({
      sessionId: active.sessionId,
      sealedToken: active.sealedToken,
      mcqAnswers,
      writtenAnswers,
    });
  }, [active, mcqAnswers, writtenAnswers]);

  const submitExam = useCallback(
    async (autoSubmitted: boolean) => {
      const current = activeRef.current;
      if (!current || submittingRef.current) return;
      submittingRef.current = true;
      setConfirmSubmit(false);
      setIssue("");
      setBusy(
        autoSubmitted
          ? "Exam locked — grading your paper with AI examiner…"
          : "Grading your paper with AI examiner…",
      );
      try {
        const res = await examApi<{ result: GradedExamResult }>({
          action: "submit",
          sessionId: current.sessionId,
          sealedToken: current.sealedToken,
          mcqAnswers: mcqRef.current,
          writtenAnswers: writtenRef.current,
          autoSubmitted,
        });
        saveDraft(null);
        syncAttemptsToVault(res.result);
        setActive(null);
        setResult(res.result);
        setNoteSaved(false);
        setCardsSaved(0);
        void loadHistory();
      } catch (e) {
        setIssue(problemText(e));
      } finally {
        setBusy("");
        submittingRef.current = false;
      }
    },
    [loadHistory],
  );

  // Server-authoritative countdown timer
  const remainingSeconds = active ? Math.max(0, Math.ceil((active.expiresAt - now) / 1000)) : 0;

  useEffect(() => {
    if (!active) return;
    const check = () => {
      const t = Date.now();
      setNow(t);
      if (t >= active.expiresAt && !submittingRef.current) {
        void submitExam(true);
      }
    };
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [active, submitExam]);

  const handleServerStrike = useCallback(async (reason: string) => {
    const current = activeRef.current;
    if (!current) return;
    const res = await examApi<{
      strikes: number;
      flagged: boolean;
      autoSubmit: boolean;
      sealedToken?: string;
    }>({
      action: "strike",
      sessionId: current.sessionId,
      sealedToken: current.sealedToken,
      reason,
    });
    setActive((prev) =>
      prev
        ? {
            ...prev,
            strikes: Math.max(prev.strikes, res.strikes),
            flagged: prev.flagged || res.flagged,
            ...(res.sealedToken ? { sealedToken: res.sealedToken } : {}),
          }
        : prev,
    );
    return { strikes: res.strikes, autoSubmit: res.autoSubmit };
  }, []);

  const guard = useExamGuard({
    active: Boolean(active) && !busy,
    initialStrikes: active?.strikes ?? 0,
    onStrike: handleServerStrike,
    onAutoSubmit: () => {
      void submitExam(true);
    },
  });

  const effectiveBusy = busy || (bgJob?.status === "running" ? bgJob.label : "");

  async function startPaper(opts?: { focusPrompts?: string[]; overrideTopic?: string; overrideSubject?: string; overrideKind?: ExamKind }) {
    if (effectiveBusy) return;
    setIssue("");
    const targetKind = opts?.overrideKind ?? exam;
    const targetSubject = opts?.overrideSubject ?? subject;
    const effectiveTopic = (opts?.overrideTopic ?? customTopic.trim()) || selectedStrand || "";
    const questionCount = mode === "theory" ? Math.min(5, Math.max(2, count > 5 ? 3 : count)) : count;
    const label = opts?.focusPrompts?.length
      ? "Generating targeted retake paper…"
      : `Generating ${targetKind.toUpperCase()} ${subjectById(targetSubject).name} paper…`;
    const readyLabel = `${targetKind.toUpperCase()} ${subjectById(targetSubject).name} paper is ready`;

    const subjectTopics = new Set(savedTopics.filter(t=>t.subjectId===targetSubject).map(t=>t.id));
    const review = vault.all("attempt").filter(a=>subjectTopics.has(a.topicId) && !a.fixed && a.chosen !== a.answer)
      .sort((a,b)=>b.at-a.at).slice(0,20).map(a=>a.prompt);
    await backgroundJobs.startExamJob({
      id: "wassce-exam",
      label,
      readyLabel,
      href: "/app/studio/exam",
      activeStorageKey: ACTIVE_STORAGE_KEY,
      payload: {
        action: "start",
        review,
        kind: targetKind,
        subject: targetSubject,
        topic: effectiveTopic,
        mode: opts?.focusPrompts?.length ? "objectives" : mode,
        difficulty,
        questionCount: opts?.focusPrompts?.length ? Math.max(3, Math.min(15, opts.focusPrompts.length)) : questionCount,
        ...(timeSetting === "custom" && !opts?.focusPrompts?.length ? { durationMinutes: customMinutes } : {}),
        ...(opts?.focusPrompts?.length ? { focusPrompts: opts.focusPrompts } : {}),
      },
    });
  }

  function saveExplanationsAsNote(res: GradedExamResult) {
    const subjectName = subjectById(res.subject).name;
    const lines: string[] = [
      `# ${res.kind.toUpperCase()} Revision Note — ${subjectName}`,
      `Topic: ${res.topic} | Score: ${res.scorePct}%${res.gradeEstimate ? ` (${res.gradeEstimate})` : ""}`,
      "",
      res.overallSummary,
      "",
      "## Detailed Explanations & Model Answers",
    ];
    res.items.forEach((item, i) => {
      if (item.type === "mcq") {
        lines.push(
          `### Q${i + 1}. ${item.prompt}`,
          `- **Correct answer:** ${item.options[item.answer]}`,
          `- **Your choice:** ${item.chosen >= 0 ? item.options[item.chosen] : "Not answered"} (${item.correct ? "Correct" : "Missed"})`,
          `- **Explanation:** ${item.explanation}`,
          "",
        );
      } else {
        lines.push(
          `### Q${i + 1} (${item.marksEarned}/${item.maxMarks} marks). ${item.prompt}`,
          `- **Strengths:** ${item.strengths}`,
          `- **Corrections:** ${item.corrections}`,
          `- **Model Answer:** ${item.modelAnswer}`,
          "",
        );
      }
    });
    vault.put("material", newId(), {
      title: `${res.kind.toUpperCase()} Notes · ${subjectName} · ${res.topic}`.slice(0, 90),
      subjectId: res.subject,
      from: "note",
      text: lines.join("\n"),
      createdAt: Date.now(),
      topicsReady: false,
    });
    setNoteSaved(true);
  }

  function turnWeakTopicsIntoFlashcards(res: GradedExamResult) {
    const subjectName = subjectById(res.subject).name;
    const topicId = addTopic({
      subjectId: res.subject,
      title: `Weak areas · ${res.topic || subjectName}`.slice(0, 80),
      summary: `Flashcards generated from missed ${res.kind.toUpperCase()} questions.`,
    });
    const missed = res.items.filter((item) =>
      item.type === "mcq" ? !item.correct : item.marksEarned / Math.max(1, item.maxMarks) < 0.7,
    );
    const source = missed.length ? missed : res.items.slice(0, 6);
    let created = 0;
    for (const item of source.slice(0, 15)) {
      if (item.type === "mcq") {
        vault.put("card", newId(), {
          topicId,
          front: item.prompt.slice(0, 400),
          back: `${item.options[item.answer]}\n\n${item.explanation}`.slice(0, 600),
          level: 0,
          due: Date.now(),
        });
      } else {
        vault.put("card", newId(), {
          topicId,
          front: item.prompt.slice(0, 400),
          back: item.modelAnswer.slice(0, 600),
          level: 0,
          due: Date.now(),
        });
      }
      created++;
    }
    setCardsSaved(created);
  }

  // Readiness grouped by subject for selected exam kind
  const readiness = useMemo(() => {
    const completed = history.filter((h) => h.kind === exam && h.submittedAt !== null && h.scorePct !== null);
    const subjects = [...new Set(completed.map((h) => h.subject))];
    return subjects.map((subj) => {
      const runs = completed
        .filter((h) => h.subject === subj)
        .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0));
      const latest = runs[0];
      const prev = runs[1];
      return {
        subject: subj,
        score: latest.scorePct ?? 0,
        delta: prev && prev.scorePct !== null ? (latest.scorePct ?? 0) - prev.scorePct : null,
        verified: !latest.flagged,
      };
    });
  }, [history, exam]);

  // 1) ACTIVE EXAM VIEW
  if (active) {
    const q = active.questions[index];
    const answeredCount = active.questions.reduce((sum, item) => {
      if (item.type === "mcq") return sum + (mcqAnswers[item.id] !== undefined ? 1 : 0);
      return sum + ((writtenAnswers[item.id] ?? "").trim().length > 0 ? 1 : 0);
    }, 0);

    return (
      <ExamGuard
        active={true}
        strikes={guard.strikes}
        warning={guard.warning}
        onDismissWarning={guard.dismissWarning}
        pasteNotice={guard.pasteNotice}
        remainingSeconds={remainingSeconds}
        answeredLabel={`${answeredCount}/${active.questions.length} answered`}
      >
        <div className="rounded-3xl border border-line bg-wash p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-2">
            <span className="font-semibold text-ink">
              {active.kind.toUpperCase()} · {subjectById(active.subject).name}
            </span>
            <span>
              {active.topic} · {active.difficulty}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {active.questions.map((item, i) => {
              const isDone =
                item.type === "mcq"
                  ? mcqAnswers[item.id] !== undefined
                  : (writtenAnswers[item.id] ?? "").trim().length > 0;
              const isCurrent = i === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`press min-h-9 min-w-9 rounded-xl border px-2.5 text-xs font-semibold tabular-nums ${
                    isCurrent
                      ? "border-ink bg-ink text-bg"
                      : isDone
                        ? "border-yes/50 bg-yes-wash text-yes"
                        : "border-line bg-bg text-ink-2 hover:bg-press"
                  }`}
                >
                  {item.type === "mcq" ? i + 1 : `P2·${i + 1}`}
                </button>
              );
            })}
          </div>
        </div>

        {busy && <AIProgressBar label={busy} kind="grading" />}
        {issue && <Problem text={issue} onRetry={() => void submitExam(false)} />}

        {q && (
          <div className="grid gap-4 rounded-3xl border border-line bg-bg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-wash px-3 py-1 text-xs font-semibold text-ink-2">
                {q.type === "mcq" ? "Paper 1 · Objective" : "Paper 2 · Theory / Essay"} · {q.marks}{" "}
                {q.marks === 1 ? "mark" : "marks"}
              </span>
              {q.topic && <span className="text-xs text-ink-3">{q.topic}</span>}
            </div>
            <h2 className="text-xl">
              Question {index + 1} of {active.questions.length}
            </h2>
            <StudyText text={q.prompt} />

            {q.type === "mcq" ? (
              <div className="grid gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const selected = mcqAnswers[q.id] === optIdx;
                  const letter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={Boolean(busy)}
                      aria-pressed={selected}
                      onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`press flex items-start gap-3 rounded-2xl border p-4 text-left ${
                        selected ? "border-ink bg-wash" : "border-line bg-bg hover:bg-wash/60"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          selected ? "bg-ink text-bg" : "bg-wash text-ink-2"
                        }`}
                      >
                        {letter}
                      </span>
                      <div className="min-w-0 flex-1">
                        <StudyText text={opt} />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <TextArea
                label="Your written answer (pasting is disabled)"
                rows={7}
                maxLength={4500}
                disabled={Boolean(busy)}
                placeholder="Show your working, definitions, and structured points clearly…"
                value={writtenAnswers[q.id] ?? ""}
                onChange={(e) => setWrittenAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                {...guard.inputGuardProps}
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button look="soft" disabled={index === 0 || Boolean(busy)} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
            Previous
          </Button>
          {index < active.questions.length - 1 ? (
            <Button disabled={Boolean(busy)} onClick={() => setIndex((i) => Math.min(active.questions.length - 1, i + 1))}>
              Next question
            </Button>
          ) : (
            <Button disabled={Boolean(busy)} onClick={() => setConfirmSubmit(true)}>
              Finish & submit paper
            </Button>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-wash p-4">
          {!confirmSubmit ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-2">
                {answeredCount < active.questions.length
                  ? `${active.questions.length - answeredCount} question(s) still unanswered.`
                  : "All questions answered — ready to submit for server marking."}
              </p>
              <Button look="soft" disabled={Boolean(busy)} onClick={() => setConfirmSubmit(true)}>
                Submit paper now
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <p className="text-sm font-semibold text-ink">
                Submit now for official server & AI marking? Unanswered questions receive 0 marks.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={Boolean(busy)} onClick={() => void submitExam(false)}>
                  Confirm submit
                </Button>
                <Button look="soft" disabled={Boolean(busy)} onClick={() => setConfirmSubmit(false)}>
                  Keep working
                </Button>
              </div>
            </div>
          )}
        </div>
      </ExamGuard>
    );
  }

  // 2) GRADED RESULTS VIEW
  if (result) {
    const missedPrompts = result.items
      .filter((item) => (item.type === "mcq" ? !item.correct : item.marksEarned / Math.max(1, item.maxMarks) < 0.65))
      .map((item) => item.prompt);
    const wassceBadge = result.kind === "wassce" ? grade(result.scorePct) : result.gradeEstimate;

    return (
      <div className="grid gap-5">
        <div className="rounded-3xl border border-line bg-wash p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-2">
              {result.kind.toUpperCase()} · {subjectById(result.subject).name} · {result.topic}
            </p>
            <div className="flex flex-wrap gap-2">
              {result.verified ? (
                <span className="rounded-full border border-yes/40 bg-yes-wash px-3 py-1 text-xs font-bold text-yes">
                  Anti-Cheat Verified{result.xpAwarded > 0 ? ` · +${result.xpAwarded} XP` : ""}
                </span>
              ) : result.flagged ? (
                <span className="rounded-full border border-no/40 bg-no-wash px-3 py-1 text-xs font-bold text-no">
                  Flagged ({result.strikes}/3 strikes)
                </span>
              ) : (
                <span className="rounded-full border border-gold bg-gold-wash px-3 py-1 text-xs font-bold text-ink">
                  Overtime submission
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <h2 className="text-5xl tabular-nums">{result.scorePct}%</h2>
            {wassceBadge && (
              <span className="rounded-2xl bg-ink px-3.5 py-1.5 font-display text-lg font-semibold text-bg">
                {result.kind === "wassce" ? `≈ ${wassceBadge}` : wassceBadge}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-ink-2">
            {result.totalMarksEarned}/{result.totalMaxMarks} total marks
            {result.mcqMax > 0 ? ` · Paper 1: ${result.mcqEarned}/${result.mcqMax}` : ""}
            {result.writtenMax > 0 ? ` · Paper 2: ${result.writtenEarned}/${result.writtenMax}` : ""}
            {result.autoSubmitted ? " · Auto-submitted" : ""}
          </p>
          <p className="mt-1 text-xs text-ink-3">Practice grades are estimates, not official WAEC results.</p>
        </div>

        <div className="rounded-3xl border border-line bg-bg p-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-3">AI Examiner Report</p>
          <TypedFeedback key={result.sessionId} text={result.overallSummary} />
        </div>

        <div className="flex flex-wrap gap-2.5">
          {missedPrompts.length > 0 && (
            <Button
              disabled={Boolean(busy)}
              onClick={() =>
                void startPaper({
                  focusPrompts: missedPrompts,
                  overrideTopic: `Retake missed · ${result.topic}`.slice(0, 120),
                  overrideSubject: result.subject,
                  overrideKind: result.kind,
                })
              }
            >
              {busy || `Retake ${missedPrompts.length} missed question${missedPrompts.length === 1 ? "" : "s"}`}
            </Button>
          )}
          <Button look="soft" disabled={noteSaved} onClick={() => saveExplanationsAsNote(result)}>
            {noteSaved ? "Saved in Library" : "Save explanations as Study Note"}
          </Button>
          <Button look="soft" disabled={cardsSaved > 0} onClick={() => turnWeakTopicsIntoFlashcards(result)}>
            {cardsSaved > 0 ? `Created ${cardsSaved} flashcards` : "Turn weak topics into Flashcards"}
          </Button>
          {cardsSaved > 0 && (
            <LinkButton look="plain" href="/app/practice/cards">
              Open Flashcards
            </LinkButton>
          )}
          <LinkButton look="plain" href="/app/studio/mistakes">
            Open Mistake Book
          </LinkButton>
        </div>

        {issue && <Problem text={issue} />}

        <div className="grid gap-3">
          <h3 className="text-xl">Question-by-question breakdown</h3>
          {result.items.map((item, i) => {
            if (item.type === "mcq") {
              return (
                <details
                  key={item.id}
                  open={!item.correct}
                  className="rounded-2xl border border-line bg-bg p-4"
                >
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold">
                    <span>
                      Q{i + 1} · {item.topic || "Objective"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.correct ? "bg-yes-wash text-yes" : "bg-no-wash text-no"
                      }`}
                    >
                      {item.correct ? "Correct (1/1)" : item.chosen === -1 ? "Skipped (0/1)" : "Missed (0/1)"}
                    </span>
                  </summary>
                  <div className="mt-3 grid gap-2 text-sm">
                    <StudyText text={item.prompt} />
                    <p className="text-ink-2">
                      <strong>Your choice:</strong> {item.chosen >= 0 ? item.options[item.chosen] : "No option selected"}
                    </p>
                    <p className="text-yes">
                      <strong>Correct answer:</strong> {item.options[item.answer]}
                    </p>
                    <div className="rounded-xl bg-wash p-3">
                      <StudyText text={item.explanation} />
                    </div>
                  </div>
                </details>
              );
            }

            const ratio = item.marksEarned / Math.max(1, item.maxMarks);
            const theoryFeedbackMd = [
              `**Strengths:** ${item.strengths}`,
              `**Corrections:** ${item.corrections}`,
              `**Model Answer:**\n${item.modelAnswer}`,
            ].join("\n\n");

            return (
              <details key={item.id} open className="rounded-2xl border border-line bg-bg p-4">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    Q{i + 1} · Paper 2 Theory{item.topic ? ` · ${item.topic}` : ""}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      ratio >= 0.7 ? "bg-yes-wash text-yes" : ratio >= 0.4 ? "bg-gold-wash text-ink" : "bg-no-wash text-no"
                    }`}
                  >
                    {item.marksEarned}/{item.maxMarks} marks
                  </span>
                </summary>
                <div className="mt-3 grid gap-3 text-sm">
                  <StudyText text={item.prompt} />
                  <div className="rounded-xl border border-line bg-wash/60 p-3">
                    <p className="mb-1 text-xs font-bold uppercase text-ink-3">Your Response</p>
                    <p className="whitespace-pre-wrap text-ink">{item.response || "No answer written."}</p>
                  </div>
                  <div className="rounded-xl bg-wash p-3.5">
                    <p className="mb-1.5 text-xs font-bold uppercase text-ink-3">AI Rubric Marking & Model Answer</p>
                    <TypedFeedback key={`${result.sessionId}_${item.id}`} text={theoryFeedbackMd} />
                  </div>
                </div>
              </details>
            );
          })}
        </div>

        <Button look="soft" onClick={() => setResult(null)}>
          Back to Exam Simulator
        </Button>
      </div>
    );
  }

  // 3) SETUP & HISTORY VIEW
  return (
    <div className="grid gap-5">
      <p className="text-ink-2">
        Timed WASSCE and BECE practice with objective questions, AI-marked theory and
        3-strike anti-cheat verification. Clean timed attempts earn verified competition XP.
      </p>

      <div className="grid gap-4 rounded-3xl border border-line bg-bg p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Subject
            value={subject}
            pick={(s) => {
              setSubject(s);
              setSelectedStrand("");
            }}
          />
          <SelectField label="Exam level" value={exam} onChange={(e) => setExam(e.target.value as "wassce" | "bece")}>
            <option value="wassce">WASSCE (SHS 1–3)</option>
            <option value="bece">BECE (JHS / Basic 7–9)</option>
          </SelectField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Topic / Strand (from curriculum)"
            value={selectedStrand}
            onChange={(e) => setSelectedStrand(e.target.value)}
          >
            <option value="">All syllabus topics (Mixed)</option>
            {strandOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </SelectField>
          <Field
            label="Or type any custom topic"
            placeholder="e.g. Quadratic Equations, Electrolysis…"
            maxLength={140}
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Paper mode"
            value={mode}
            onChange={(e) => {
              const next = e.target.value as ExamMode;
              setMode(next);
              if (next === "theory" && count > 5) setCount(3);
              if (next !== "theory" && count < 5) setCount(10);
            }}
          >
            <option value="objectives">Paper 1: Objectives (MCQs)</option>
            <option value="theory">Paper 2: Theory / Essay</option>
            <option value="mixed">Combined: Paper 1 + Paper 2</option>
          </SelectField>

          <SelectField
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ExamDifficulty)}
          >
            <option value="foundation">Foundation</option>
            <option value="standard">Standard</option>
            <option value="challenge">{exam === "wassce" ? "WASSCE Challenge" : "BECE Challenge"}</option>
          </SelectField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={mode === "theory" ? "Theory questions" : "Objective questions"}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          >
            {(mode === "theory" ? [2, 3, 4, 5] : [5, 10, 20, 30, 40]).map((n) => (
              <option key={n} value={n}>
                {n} {mode === "theory" ? "theory questions" : mode === "mixed" ? "MCQs + Paper 2 theory" : "questions"}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Time limit"
            value={timeSetting}
            onChange={(e) => setTimeSetting(e.target.value as "auto" | "custom")}
          >
            <option value="auto">Auto (exam pace)</option>
            <option value="custom">Custom minutes</option>
          </SelectField>
        </div>

        {timeSetting === "custom" && (
          <Field
            label="Custom duration (minutes)"
            type="number"
            min={2}
            max={180}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(Math.max(2, Math.min(180, Number(e.target.value) || 15)))}
          />
        )}

        <div className="rounded-2xl bg-wash px-4 py-3 text-xs text-ink-2">
          {mode === "objectives" && difficulty === "standard" && !customTopic.trim() && !selectedStrand && count <= bankLimit(subject) && (
            <p className="mb-2"><strong>Instant practice</strong> · Original revision questions with extra practice on topics you missed. No AI quota needed.</p>
          )}
          <strong>Exam Guard Active:</strong> Answer keys stay sealed on the server until submission. Switching tabs,
          leaving the window, or using copy/DevTools shortcuts issues a strike — 3 strikes immediately auto-submit and
          flag the paper.
        </div>

        <Button size="lg" disabled={Boolean(effectiveBusy)} onClick={() => void startPaper()}>
          {effectiveBusy || `Start timed ${exam.toUpperCase()} paper`}
        </Button>

        {effectiveBusy && (
          <AIProgressBar
            label={effectiveBusy}
            kind="exam"
            startedAt={bgJob?.startedAt}
            hint="Session saver is on — you can switch to Tutor or other pages while AI prepares this paper and we will alert you when it is ready."
          />
        )}
        {issue && <Problem text={issue} onRetry={() => void startPaper()} />}
      </div>

      <div className="grid gap-3">
        <h2 className="text-xl">Readiness by subject ({exam.toUpperCase()})</h2>
        {readiness.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {readiness.map((r) => (
              <div key={r.subject} className="rounded-2xl border border-line bg-bg p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong>{subjectById(r.subject).name}</strong>
                  <span className="font-display text-lg font-semibold tabular-nums">
                    {r.score}%{exam === "wassce" ? ` · ${grade(r.score)}` : ""}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-2">
                  {r.delta !== null ? `${r.delta >= 0 ? "+" : ""}${r.delta} pts vs previous` : "First completed paper"}{" "}
                  · {r.verified ? "Verified" : "Flagged"}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-2">Complete your first timed {exam.toUpperCase()} paper to track readiness here.</p>
        )}
      </div>

      {history.length > 0 && (
        <div className="grid gap-2.5">
          <h2 className="text-xl">Recent timed papers</h2>
          {history.map((h) => (
            <button
              key={h.sessionId}
              type="button"
              onClick={() => {
                if (h.resultJson) {
                  try {
                    setResult(JSON.parse(h.resultJson) as GradedExamResult);
                    setNoteSaved(false);
                    setCardsSaved(0);
                    return;
                  } catch {}
                }
                // Resume unfinished paper if still within timer
                if (h.submittedAt === null) {
                  setBusy("Opening exam session…");
                  void examApi<{ submitted: boolean; session?: ActiveExamSession; result?: GradedExamResult }>({
                    action: "get",
                    sessionId: h.sessionId,
                  })
                    .then((res) => {
                      if (res.submitted && res.result) {
                        setResult(res.result);
                        setNoteSaved(false);
                        setCardsSaved(0);
                      } else if (res.session) {
                        const saved = loadDraft();
                        const same = saved && saved.sessionId === res.session.sessionId;
                        setResult(null);
                        setMcqAnswers(same ? saved.mcqAnswers : {});
                        setWrittenAnswers(same ? saved.writtenAnswers : {});
                        setIndex(0);
                        setConfirmSubmit(false);
                        setNow(Date.now());
                        setActive(res.session);
                      }
                    })
                    .catch((e) => setIssue(problemText(e)))
                    .finally(() => setBusy(""));
                }
              }}
              className="press flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-wash p-4 text-left hover:bg-press"
            >
              <div>
                <p className="font-semibold">
                  {h.kind.toUpperCase()} · {subjectById(h.subject).name}
                </p>
                <p className="text-xs text-ink-2">
                  {h.topic} · {h.mode} · {new Date(h.startedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {h.submittedAt !== null ? (
                  <>
                    <span className="font-display text-lg font-semibold tabular-nums">{h.scorePct ?? 0}%</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        h.flagged ? "bg-no-wash text-no" : "bg-yes-wash text-yes"
                      }`}
                    >
                      {h.flagged ? `Flagged (${h.strikes}/3)` : "Verified"}
                    </span>
                  </>
                ) : (
                  <span className="rounded-full bg-gold-wash px-3 py-1 text-xs font-semibold text-ink">Resume</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
