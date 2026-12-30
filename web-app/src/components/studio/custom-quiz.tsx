"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { backgroundJobs, loadPageDraft, savePageDraft } from "@/lib/background-jobs";
import { resources } from "@/lib/curriculum";
import { useProfile } from "@/lib/session";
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
  type ExamMode,
  type GradedExamResult,
} from "../exam-guard";
import { AIProgressBar } from "../ai-progress";
import { GradualStudyText, StudyText } from "../study-text";
import { Button, Choice, Field, LinkButton, Problem, SelectField, TextArea } from "../ui";
import { Subject } from "./shared";

const SEED_KEY = "educlass:custom-quiz-seed";
const ACTIVE_KEY = "educlass:active-custom-quiz";
const FORM_DRAFT_KEY = "custom-quiz-form";

interface CustomQuizFormDraft {
  subject: string;
  topic: string;
  selectedMaterialId: string;
  customNotes: string;
  mode: ExamMode;
  questionCount: number;
  difficulty: ExamDifficulty;
  durationMinutes: number;
}

interface QuizSeed {
  subjectId?: string;
  subject?: string;
  topic?: string;
  notes?: string;
  durationMinutes?: number;
  questionCount?: number;
  mode?: ExamMode;
}

interface SavedDraft {
  sessionId: string;
  sealedToken?: string;
  mcqAnswers: Record<string, number>;
  writtenAnswers: Record<string, string>;
}

async function quizApi<T>(payload: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/exams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new TutorProblem(data.error || "Quiz request failed. Try again.");
  return data;
}

function saveDraft(draft: SavedDraft | null) {
  try {
    if (!draft) sessionStorage.removeItem(ACTIVE_KEY);
    else sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(draft));
  } catch {}
}

function loadDraft(): SavedDraft | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_KEY);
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
  const title = `Custom Quiz · ${result.topic || subjectName}`.slice(0, 80);
  const existingTopic = vault.all("topic").find((t) => t.subjectId === result.subject && t.title === title);
  const topicId =
    existingTopic?.id ??
    addTopic({
      subjectId: result.subject,
      title,
      summary: `Custom timed quiz on ${result.topic || subjectName}.`,
    });

  const now = result.submittedAt || Date.now();
  let idx = 0;
  for (const item of result.items) {
    if (item.type !== "mcq") continue;
    vault.put("attempt", `cquiz_${result.sessionId}_${idx++}`, {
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
}

function TypedFeedback({ text }: { text: string }) {
  const [kick, setKick] = useState(true);
  useEffect(() => {
    setKick(false);
  }, []);
  return <GradualStudyText text={text} streaming={kick} startEmpty />;
}

export default function CustomQuiz() {
  const profile = useProfile();
  const materials = useAll("material");
  const bgJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<ActiveExamSession>("custom-quiz"),
    () => undefined,
  );

  // Builder state
  const [subject, setSubject] = useState(profile.subjects[0] || "core_maths");
  const [topic, setTopic] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [customNotes, setCustomNotes] = useState("");
  const [seedNotice, setSeedNotice] = useState("");
  const [mode, setMode] = useState<ExamMode>("mixed");
  const [questionCount, setQuestionCount] = useState(8);
  const [difficulty, setDifficulty] = useState<ExamDifficulty>("standard");
  const [durationMinutes, setDurationMinutes] = useState(12);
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

  const suggestedTopics = useMemo(() => {
    const ids = new Set(curriculumIds([subject]));
    const curr = resources.filter((r) => ids.has(r.subject) && r.kind === "learner").flatMap((r) => r.topics);
    return [...new Set(curr)].slice(0, 12);
  }, [subject]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMaterialId) ?? null,
    [materials, selectedMaterialId],
  );

  const loadHistory = useCallback(async () => {
    try {
      const data = await quizApi<{ sessions: ExamHistoryItem[] }>({ action: "list", kind: "custom", limit: 20 });
      setHistory(data.sessions);
    } catch {
      // Non-fatal offline
    }
  }, []);

  // Load saved form draft, any seed from Tutor/Curriculum Reader, AND restore active custom quiz if refreshed
  useEffect(() => {
    void loadHistory();

    const savedForm = loadPageDraft<Partial<CustomQuizFormDraft>>(FORM_DRAFT_KEY);
    if (savedForm) {
      if (savedForm.subject) setSubject(savedForm.subject);
      if (typeof savedForm.topic === "string") setTopic(savedForm.topic);
      if (typeof savedForm.selectedMaterialId === "string") setSelectedMaterialId(savedForm.selectedMaterialId);
      if (typeof savedForm.customNotes === "string") setCustomNotes(savedForm.customNotes);
      if (savedForm.mode) setMode(savedForm.mode);
      if (typeof savedForm.questionCount === "number") setQuestionCount(savedForm.questionCount);
      if (savedForm.difficulty) setDifficulty(savedForm.difficulty);
      if (typeof savedForm.durationMinutes === "number") setDurationMinutes(savedForm.durationMinutes);
    }
    setFormLoaded(true);

    try {
      const rawSeed = sessionStorage.getItem(SEED_KEY);
      if (rawSeed) {
        sessionStorage.removeItem(SEED_KEY);
        const parsed = JSON.parse(rawSeed) as QuizSeed;
        const nextSubject = parsed.subjectId || parsed.subject;
        if (nextSubject) setSubject(subjectById(nextSubject).id);
        if (parsed.topic) setTopic(parsed.topic.slice(0, 140));
        if (typeof parsed.durationMinutes === "number" && parsed.durationMinutes >= 2 && parsed.durationMinutes <= 60) {
          setDurationMinutes(Math.round(parsed.durationMinutes));
        }
        if (typeof parsed.questionCount === "number" && parsed.questionCount >= 3 && parsed.questionCount <= 20) {
          setQuestionCount(Math.round(parsed.questionCount));
        }
        if (
          parsed.mode === "objectives" ||
          parsed.mode === "short_answer" ||
          parsed.mode === "theory" ||
          parsed.mode === "mixed"
        ) {
          setMode(parsed.mode);
        }
        if (parsed.notes) {
          setCustomNotes(parsed.notes.slice(0, 18_000));
          setSeedNotice("Loaded your study notes from Tutor / Curriculum Reader — choose your settings and start!");
        } else if (parsed.topic) {
          setSeedNotice(`Topic "${parsed.topic}" loaded — pick question types, timer, and start!`);
        }
      }
    } catch {}

    const draft = loadDraft();
    if (!draft) return;
    setBusy("Restoring your active timed quiz…");
    void quizApi<{ submitted: boolean; session?: ActiveExamSession; result?: GradedExamResult }>({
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
      .catch(() => saveDraft(null))
      .finally(() => setBusy(""));
  }, [loadHistory]);

  // Persist builder form draft across tab switches
  useEffect(() => {
    if (!formLoaded) return;
    savePageDraft<CustomQuizFormDraft>(FORM_DRAFT_KEY, {
      subject,
      topic,
      selectedMaterialId,
      customNotes,
      mode,
      questionCount,
      difficulty,
      durationMinutes,
    });
  }, [formLoaded, subject, topic, selectedMaterialId, customNotes, mode, questionCount, difficulty, durationMinutes]);

  // Consume background quiz generation the instant it finishes (even if user left and returned!)
  useEffect(() => {
    if (bgJob?.status === "ready" && bgJob.result) {
      setResult(null);
      setMcqAnswers({});
      setWrittenAnswers({});
      setIndex(0);
      setConfirmSubmit(false);
      setNow(Date.now());
      setActive(bgJob.result);
      backgroundJobs.clear("custom-quiz");
    } else if (bgJob?.status === "error" && bgJob.error) {
      setIssue(bgJob.error);
      backgroundJobs.clear("custom-quiz");
    }
  }, [bgJob]);

  useEffect(() => {
    if (!active) return;
    saveDraft({
      sessionId: active.sessionId,
      sealedToken: active.sealedToken,
      mcqAnswers,
      writtenAnswers,
    });
  }, [active, mcqAnswers, writtenAnswers]);

  const submitQuiz = useCallback(
    async (autoSubmitted: boolean) => {
      const current = activeRef.current;
      if (!current || submittingRef.current) return;
      submittingRef.current = true;
      setConfirmSubmit(false);
      setIssue("");
      setBusy(
        autoSubmitted
          ? "Quiz locked — AI examiner is marking your responses…"
          : "AI examiner is marking your answers against the rubric…",
      );
      try {
        const res = await quizApi<{ result: GradedExamResult }>({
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

  const remainingSeconds = active ? Math.max(0, Math.ceil((active.expiresAt - now) / 1000)) : 0;

  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= active.expiresAt && !submittingRef.current) {
        void submitQuiz(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [active, submitQuiz]);

  const handleServerStrike = useCallback(async (reason: string) => {
    const current = activeRef.current;
    if (!current) return;
    const res = await quizApi<{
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
      void submitQuiz(true);
    },
  });

  const effectiveBusy = busy || (bgJob?.status === "running" ? bgJob.label : "");

  async function startQuiz(opts?: { focusPrompts?: string[]; overrideTopic?: string; overrideSubject?: string }) {
    if (effectiveBusy) return;
    setIssue("");

    const effectiveSubject = opts?.overrideSubject ?? (selectedMaterial ? selectedMaterial.subjectId : subject);
    const effectiveTopic =
      opts?.overrideTopic ?? (topic.trim() || selectedMaterial?.title || subjectById(effectiveSubject).name);
    const attachedNotes = selectedMaterial ? selectedMaterial.text.slice(0, 18_000) : customNotes.slice(0, 18_000);
    const count = opts?.focusPrompts?.length
      ? Math.max(3, Math.min(15, opts.focusPrompts.length))
      : Math.max(3, Math.min(20, questionCount));
    const mins = Math.max(2, Math.min(60, durationMinutes));

    const label = opts?.focusPrompts?.length
      ? "Building targeted retake quiz…"
      : `Building your timed ${subjectById(effectiveSubject).name} quiz…`;
    const readyLabel = `${subjectById(effectiveSubject).name} custom quiz is ready`;

    await backgroundJobs.startExamJob({
      id: "custom-quiz",
      label,
      readyLabel,
      href: "/app/studio/custom-quiz",
      activeStorageKey: ACTIVE_KEY,
      payload: {
        action: "start",
        kind: "custom",
        subject: effectiveSubject,
        topic: effectiveTopic,
        notes: attachedNotes,
        mode: opts?.focusPrompts?.length ? "mixed" : mode,
        difficulty,
        questionCount: count,
        durationMinutes: mins,
        ...(opts?.focusPrompts?.length ? { focusPrompts: opts.focusPrompts } : {}),
      },
    });
  }

  function saveExplanationsAsNote(res: GradedExamResult) {
    const subjectName = subjectById(res.subject).name;
    const lines: string[] = [
      `# Custom Quiz Study Notes — ${res.topic || subjectName}`,
      `Subject: ${subjectName} | Score: ${res.scorePct}% (${res.totalMarksEarned}/${res.totalMaxMarks})`,
      "",
      res.overallSummary,
      "",
      "## Questions, Feedback & Model Answers",
    ];
    res.items.forEach((item, i) => {
      if (item.type === "mcq") {
        lines.push(
          `### Q${i + 1}. ${item.prompt}`,
          `- **Correct answer:** ${item.options[item.answer]}`,
          `- **Your answer:** ${item.chosen >= 0 ? item.options[item.chosen] : "Skipped"}`,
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
      title: `Quiz Notes · ${res.topic || subjectName}`.slice(0, 90),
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
      title: `Quiz cards · ${res.topic || subjectName}`.slice(0, 80),
      summary: `Flashcards created from custom timed quiz on ${res.topic || subjectName}.`,
    });
    const missed = res.items.filter((item) =>
      item.type === "mcq" ? !item.correct : item.marksEarned / Math.max(1, item.maxMarks) < 0.7,
    );
    const pool = missed.length ? missed : res.items.slice(0, 6);
    let created = 0;
    for (const item of pool.slice(0, 15)) {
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

  // 1) ACTIVE QUIZ VIEW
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
              {subjectById(active.subject).name} · {active.topic}
            </span>
            <span className="capitalize">{active.difficulty}</span>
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
                  {item.type === "mcq" ? i + 1 : `W·${i + 1}`}
                </button>
              );
            })}
          </div>
        </div>

        {busy && <AIProgressBar label={busy} kind="grading" />}
        {issue && <Problem text={issue} onRetry={() => void submitQuiz(false)} />}

        {q && (
          <div className="grid gap-4 rounded-3xl border border-line bg-bg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-wash px-3 py-1 text-xs font-semibold text-ink-2">
                {q.type === "mcq"
                  ? "Multiple Choice"
                  : q.type === "short"
                    ? "Short Answer · AI-Marked"
                    : "Theory Essay · AI-Marked"}{" "}
                · {q.marks} {q.marks === 1 ? "mark" : "marks"}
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
                label="Your answer (pasting is disabled)"
                rows={q.type === "theory" ? 7 : 4}
                maxLength={4500}
                disabled={Boolean(busy)}
                placeholder={
                  q.type === "theory"
                    ? "Write a thorough structured answer with explanations, formulas, or examples…"
                    : "Write a clear, concise answer showing key terms or steps…"
                }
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
              Submit for AI marking
            </Button>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-wash p-4">
          {!confirmSubmit ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-2">
                {answeredCount < active.questions.length
                  ? `${active.questions.length - answeredCount} question(s) still unanswered.`
                  : "All questions answered — ready for strict AI rubric marking."}
              </p>
              <Button look="soft" disabled={Boolean(busy)} onClick={() => setConfirmSubmit(true)}>
                Submit quiz now
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <p className="text-sm font-semibold text-ink">
                Submit your quiz now? Unanswered questions receive 0 marks.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={Boolean(busy)} onClick={() => void submitQuiz(false)}>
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

    return (
      <div className="grid gap-5">
        <div className="rounded-3xl border border-line bg-wash p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-2">
              {subjectById(result.subject).name} · {result.topic}
            </p>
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

          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <h2 className="text-5xl tabular-nums">{result.scorePct}%</h2>
            {result.gradeEstimate && (
              <span className="rounded-2xl bg-ink px-3.5 py-1.5 font-display text-lg font-semibold text-bg">
                ≈ {result.gradeEstimate}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-ink-2">
            {result.totalMarksEarned}/{result.totalMaxMarks} marks earned
            {result.mcqMax > 0 ? ` · MCQ: ${result.mcqEarned}/${result.mcqMax}` : ""}
            {result.writtenMax > 0 ? ` · Written: ${result.writtenEarned}/${result.writtenMax}` : ""}
            {result.autoSubmitted ? " · Auto-submitted" : ""}
          </p>
        </div>

        <div className="rounded-3xl border border-line bg-bg p-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-3">AI Examiner Feedback</p>
          <TypedFeedback key={result.sessionId} text={result.overallSummary} />
        </div>

        <div className="flex flex-wrap gap-2.5">
          {missedPrompts.length > 0 && (
            <Button
              disabled={Boolean(busy)}
              onClick={() =>
                void startQuiz({
                  focusPrompts: missedPrompts,
                  overrideTopic: `Retake missed · ${result.topic}`.slice(0, 120),
                  overrideSubject: result.subject,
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
        </div>

        {issue && <Problem text={issue} />}

        <div className="grid gap-3">
          <h3 className="text-xl">Marked answers & rubrics</h3>
          {result.items.map((item, i) => {
            if (item.type === "mcq") {
              return (
                <details key={item.id} open={!item.correct} className="rounded-2xl border border-line bg-bg p-4">
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold">
                    <span>
                      Q{i + 1} · {item.topic || "Multiple Choice"}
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
                      <strong>Your choice:</strong> {item.chosen >= 0 ? item.options[item.chosen] : "Not answered"}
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
            const rubricMd = [
              `**Strengths:** ${item.strengths}`,
              `**Corrections:** ${item.corrections}`,
              `**Model Answer:**\n${item.modelAnswer}`,
            ].join("\n\n");

            return (
              <details key={item.id} open className="rounded-2xl border border-line bg-bg p-4">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    Q{i + 1} · {item.type === "short" ? "Short Answer" : "Theory Essay"}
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
                    <TypedFeedback key={`${result.sessionId}_${item.id}`} text={rubricMd} />
                  </div>
                </div>
              </details>
            );
          })}
        </div>

        <Button look="soft" onClick={() => setResult(null)}>
          Build another custom quiz
        </Button>
      </div>
    );
  }

  const instant = (mode === "objectives" || mode === "mixed") && difficulty === "standard" &&
    !customNotes.trim() && !selectedMaterial && (!topic.trim() || topic.trim()===subjectById(subject).name) &&
    questionCount <= bankLimit(subject);
  // 3) BUILDER VIEW
  return (
    <div className="grid gap-5">
      <p className="text-ink-2">
        Create your own timed quiz on any subject, topic, or saved Library note. Answer under strict 3-strike Exam
        Guard protection. Instant practice uses a built-in answer key. AI marks extended written work.
      </p>

      {seedNotice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold bg-gold-wash px-4 py-3 text-sm font-medium text-ink">
          <span>{seedNotice}</span>
          <button
            type="button"
            className="text-xs font-semibold underline underline-offset-4"
            onClick={() => {
              setSeedNotice("");
              setCustomNotes("");
            }}
          >
            Clear attached notes
          </button>
        </div>
      )}

      <div className="grid gap-4 rounded-3xl border border-line bg-bg p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Subject
            value={subject}
            pick={(s) => {
              setSubject(s);
              setSelectedMaterialId("");
            }}
          />
          <Field
            label="Topic or chapter"
            placeholder="e.g. Organic Chemistry, Indices, Supply & Demand…"
            maxLength={140}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>

        {suggestedTopics.length > 0 && (
          <div className="grid gap-1.5">
            <span className="text-xs font-semibold text-ink-3">Quick curriculum topics:</span>
            <div className="flex flex-wrap gap-1.5">
              {suggestedTopics.slice(0, 8).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className={`press rounded-full border px-3 py-1 text-xs font-medium ${
                    topic === t ? "border-ink bg-ink text-bg" : "border-line bg-wash text-ink-2 hover:bg-press"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {materials.length > 0 && (
          <SelectField
            label="Or generate from a saved Library note (optional)"
            value={selectedMaterialId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedMaterialId(id);
              const found = materials.find((m) => m.id === id);
              if (found) {
                setSubject(found.subjectId);
                if (!topic.trim()) setTopic(found.title);
              }
            }}
          >
            <option value="">None — use subject & topic above</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({subjectById(m.subjectId).name})
              </option>
            ))}
          </SelectField>
        )}

        {!selectedMaterial && customNotes && (
          <div className="rounded-2xl border border-line bg-wash p-3 text-xs text-ink-2">
            <strong>Attached study notes:</strong> {customNotes.slice(0, 220)}
            {customNotes.length > 220 ? "…" : ""}
          </div>
        )}

        <div className="grid gap-2">
          <span className="text-[15px] font-medium">Question types</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ["objectives", "MCQ only"],
                ["short_answer", "Short Answer"],
                ["theory", "Theory Essay"],
                ["mixed", "Mixed"],
              ] as const
            ).map(([val, label]) => (
              <Choice
                key={val}
                on={mode === val}
                className="text-sm"
                onClick={() => {
                  setMode(val);
                  if (val === "theory" && questionCount > 6) setQuestionCount(3);
                }}
              >
                {label}
              </Choice>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Questions (3–20)"
            type="number"
            min={3}
            max={20}
            value={questionCount}
            onChange={(e) => setQuestionCount(Math.max(3, Math.min(20, Number(e.target.value) || 3)))}
          />
          <SelectField
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ExamDifficulty)}
          >
            <option value="foundation">Foundation</option>
            <option value="standard">Standard</option>
            <option value="challenge">Challenge</option>
          </SelectField>
          <Field
            label="Timer (2–60 min)"
            type="number"
            min={2}
            max={60}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Math.max(2, Math.min(60, Number(e.target.value) || 5)))}
          />
        </div>

        <div className="rounded-2xl bg-wash px-4 py-3 text-xs text-ink-2">
          {instant && <p className="mb-2"><strong>Instant practice</strong> · No Gemini quota needed.{mode === "mixed" && " Short answers use exact matching."}</p>}
          <strong>Timed quiz</strong> · Countdown runs on the server and pasting is disabled. Leaving the quiz
          window 3 times auto-submits and flags the attempt.
        </div>

        <Button size="lg" disabled={Boolean(effectiveBusy)} onClick={() => void startQuiz()}>
          {effectiveBusy || (instant ? "Start timed quiz" : "Generate & start timed quiz")}
        </Button>

        {effectiveBusy && (
          <AIProgressBar
            label={effectiveBusy}
            kind="quiz"
            startedAt={bgJob?.startedAt}
            hint="Session saver is on — you can switch to Tutor or other pages while AI builds this quiz and we will alert you when it is ready."
          />
        )}
        {issue && <Problem text={issue} onRetry={() => void startQuiz()} />}
      </div>

      {history.length > 0 && (
        <div className="grid gap-2.5">
          <h2 className="text-xl">Recent custom quizzes</h2>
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
                if (h.submittedAt === null) {
                  setBusy("Opening quiz…");
                  void quizApi<{ submitted: boolean; session?: ActiveExamSession; result?: GradedExamResult }>({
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
                <p className="font-semibold">{h.topic || subjectById(h.subject).name}</p>
                <p className="text-xs text-ink-2">
                  {subjectById(h.subject).name} · {h.mode} · {new Date(h.startedAt).toLocaleDateString()}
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
