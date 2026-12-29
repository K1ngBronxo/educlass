"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  FileEdit,
  Headphones,
  Layers,
  ListChecks,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { GlassButton, GlassModal, SubjectPill } from "@/components/glass-ui";
import { FlashcardDeck, parseFlashcardsFromText } from "@/components/flashcard-deck";
import { RichStudyText } from "@/components/rich-study-text";
import { SUBJECTS, subjectById } from "@/data/curriculum";
import { StudioMode, useEduClass } from "@/lib/educlass-store";

interface MasteryStepDef {
  step: number;
  label: string;
  mode: StudioMode;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  promptTemplate: (topic: string, subject: string) => string;
}

const MASTERY_STEPS: MasteryStepDef[] = [
  {
    step: 1,
    label: "Guided Lesson",
    mode: "guided_lesson",
    description: "Step-by-step intuition, core rules, and worked example.",
    icon: BookOpen,
    promptTemplate: (t, s) => `Teach a 4-part Guided Lesson for ${s}: ${t}.`,
  },
  {
    step: 2,
    label: "Topic Podcast",
    mode: "podcast",
    description: "Listen to a spoken 2-minute audio revision briefing.",
    icon: Headphones,
    promptTemplate: (t, s) => `Create a spoken audio study podcast covering ${s}: ${t}.`,
  },
  {
    step: 3,
    label: "Flashcards",
    mode: "flashcards",
    description: "Active-recall Q&A cards built from your syllabus.",
    icon: Layers,
    promptTemplate: (t, s) => `Create 5 high-yield WASSCE flashcards for ${s}: ${t}.`,
  },
  {
    step: 4,
    label: "Mastery Quiz",
    mode: "practice_quiz",
    description: "Multiple-choice drill with marking-scheme explanations.",
    icon: ListChecks,
    promptTemplate: (t, s) => `Create a 4-question multiple-choice quiz on ${s}: ${t}.`,
  },
  {
    step: 5,
    label: "Smart Text Lesson",
    mode: "study_guide",
    description: "Compact formulas, definitions, and examiner tips.",
    icon: Sparkles,
    promptTemplate: (t, s) => `Build a crisp Smart Text Study Guide for ${s}: ${t}.`,
  },
  {
    step: 6,
    label: "True / False Check",
    mode: "true_false",
    description: "Fast misconception checks before exam day.",
    icon: CheckCircle2,
    promptTemplate: (t, s) => `Create 5 rapid True/False misconception checks on ${s}: ${t}.`,
  },
  {
    step: 7,
    label: "Spaced Repetition",
    mode: "socratic",
    description: "Interactive Socratic check-in on tricky details.",
    icon: RefreshCw,
    promptTemplate: (t, s) =>
      `Run a spaced-repetition Socratic recall check on the hardest rules of ${s}: ${t}.`,
  },
  {
    step: 8,
    label: "Knowledge Gaps",
    mode: "knowledge_gaps",
    description: "Spot common exam traps and close weak areas.",
    icon: AlertTriangle,
    promptTemplate: (t, s) => `Diagnose the top 4 exam knowledge gaps and fixes for ${s}: ${t}.`,
  },
  {
    step: 9,
    label: "Oral Mock Exam",
    mode: "oral_mock",
    description: "Answer out loud or type for instant examiner grading.",
    icon: Mic,
    promptTemplate: (t, s) => `Start an Oral Mock Exam question on ${s}: ${t}.`,
  },
  {
    step: 10,
    label: "Written Mock Exam",
    mode: "written_mock",
    description: "Timed multi-part written exam with rubric feedback.",
    icon: FileEdit,
    promptTemplate: (t, s) => `Generate a timed Written Mock Exam with mark allocations on ${s}: ${t}.`,
  },
];

function daysUntil(dateStr: string): number {
  if (!dateStr) return 14;
  const target = new Date(dateStr).getTime();
  const diff = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export default function ExamPrepPage() {
  const {
    myExamPlans,
    createExamPlan,
    toggleExamPlanStep,
    deleteExamPlan,
    askEduClassAi,
    aiThinking,
  } = useEduClass();

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("emaths");
  const [examDate, setExamDate] = useState(() => {
    const d = new Date(Date.now() + 21 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [targetGrade, setTargetGrade] = useState("A1");
  const [materialNotes, setMaterialNotes] = useState("");

  // Active step runner state
  const [activeStepNum, setActiveStepNum] = useState<number>(1);
  const [stepOutput, setStepOutput] = useState<string>("");
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [mockAnswer, setMockAnswer] = useState("");

  const activePlan = useMemo(
    () => myExamPlans.find((p) => p.id === selectedPlanId) ?? myExamPlans[0] ?? null,
    [myExamPlans, selectedPlanId],
  );

  const activeStepDef = MASTERY_STEPS.find((s) => s.step === activeStepNum) ?? MASTERY_STEPS[0];

  function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    const created = createExamPlan({
      title: title.trim() || `${subjectById(subjectId).label} WASSCE Prep`,
      subjectId,
      examDate,
      targetGrade,
      materialNotes,
    });
    if (created) {
      setSelectedPlanId(created.id);
      setTitle("");
      setMaterialNotes("");
      setCreateOpen(false);
      setStepOutput("");
    }
  }

  async function runStep(stepDef: MasteryStepDef) {
    if (!activePlan) return;
    setActiveStepNum(stepDef.step);
    stopSpeaking();
    const subj = subjectById(activePlan.subjectId).label;
    const contextExtra = activePlan.materialNotes
      ? ` Focus notes: ${activePlan.materialNotes.slice(0, 500)}`
      : "";
    const reply = await askEduClassAi(
      `${stepDef.promptTemplate(activePlan.title, subj)}${contextExtra}`,
      stepDef.mode,
    );
    if (reply) setStepOutput(reply);
  }

  async function submitMockResponse(e: React.FormEvent) {
    e.preventDefault();
    if (!activePlan || !mockAnswer.trim()) return;
    const answerText = mockAnswer.trim();
    setMockAnswer("");
    const reply = await askEduClassAi(
      `Grade my ${activeStepDef.label} answer for "${activePlan.title}" out of 10 with specific rubric feedback and give me one follow-up tip. My answer: ${answerText}`,
      activeStepDef.mode,
    );
    if (reply) setStepOutput(reply);
  }

  function togglePodcastAudio() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!stepOutput) return;
    window.speechSynthesis.cancel();
    const cleanText = stepOutput.replace(/[*#`_]/g, "");
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.rate = 1.02;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  function startVoiceAnswer() {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) setMockAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  const masteryPct = activePlan ? Math.round((activePlan.completedSteps.length / 10) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium leading-tight">
            Exam Prep
          </h1>
          <p className="text-[13.5px] text-[#57534E] mt-0.5">
            Set your exam date and target grade to follow a 10-step mastery path from your own notes.
          </p>
        </div>
        <GlassButton variant="tinted" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New study plan
        </GlassButton>
      </div>

      {/* Empty State or Plan Switcher */}
      {myExamPlans.length === 0 ? (
        <div className="paper-card rounded-[20px] p-8 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-[14px] bg-[#F4E6DF] text-[#B44722] flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="font-display text-[22px] font-medium">Build your first Exam Prep plan</h2>
          <p className="text-[13.5px] text-[#57534E] max-w-md mx-auto mt-1.5">
            Add your exam date, target grade, and study topics. EDUCLASS organizes your revision
            into 10 structured steps: Guided Lessons, Audio Podcasts, Flashcards, Knowledge Gaps, and
            Oral & Written Mock Exams.
          </p>
          <div className="mt-5">
            <GlassButton variant="tinted" size="lg" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Create exam study plan
            </GlassButton>
          </div>
        </div>
      ) : (
        <>
          {/* Plan Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {myExamPlans.map((plan) => {
              const selected = plan.id === activePlan?.id;
              const pct = Math.round((plan.completedSteps.length / 10) * 100);
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlanId(plan.id);
                    setStepOutput("");
                    stopSpeaking();
                  }}
                  className={`px-3.5 py-2 rounded-[12px] border text-[13px] font-medium shrink-0 cursor-pointer transition-colors flex items-center gap-2 ${
                    selected
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.1] hover:border-[#1C1B19]/25"
                  }`}
                >
                  <span>{plan.title}</span>
                  <span
                    className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-[6px] ${
                      selected ? "bg-white/15 text-white" : "bg-[#EEE9DF] text-[#1C1B19]"
                    }`}
                  >
                    {pct}%
                  </span>
                </button>
              );
            })}
          </div>

          {activePlan && (
            <div className="grid lg:grid-cols-12 gap-5">
              {/* Left: Mastery Overview + 10-Step Path */}
              <div className="lg:col-span-5 space-y-4">
                <div className="paper-card rounded-[18px] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <SubjectPill subjectId={activePlan.subjectId} compact />
                        <span className="text-[11.5px] font-medium text-[#2D5947]">
                          Target {activePlan.targetGrade}
                        </span>
                      </div>
                      <h2 className="font-display text-[19px] font-medium">{activePlan.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteExamPlan(activePlan.id)}
                      className="p-1.5 rounded-[8px] text-[#7D776F] hover:text-[#B33629] hover:bg-[#F7E5E2]/60 cursor-pointer"
                      title="Delete plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-[#57534E]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {daysUntil(activePlan.examDate)} days until {activePlan.examDate}
                    </span>
                    <span className="font-mono-num font-semibold text-[#2D5947]">
                      {masteryPct}% mastery
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-[#EEE9DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2D5947] transition-[width] duration-300"
                      style={{ width: `${masteryPct}%` }}
                    />
                  </div>
                </div>

                {/* 10-Step Mastery List */}
                <div className="paper-card rounded-[18px] p-2.5 divide-y divide-[#1C1B19]/[0.06]">
                  {MASTERY_STEPS.map((s) => {
                    const Icon = s.icon;
                    const done = activePlan.completedSteps.includes(s.step);
                    const isSelected = activeStepNum === s.step;
                    return (
                      <div
                        key={s.step}
                        className={`flex items-center gap-2.5 p-2.5 rounded-[12px] transition-colors ${
                          isSelected ? "bg-[#F6F2E9]" : "hover:bg-[#F6F2E9]/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleExamPlanStep(activePlan.id, s.step)}
                          aria-label={`Mark step ${s.step} complete`}
                          className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            done
                              ? "bg-[#2D5947] border-[#2D5947] text-white"
                              : "bg-[#FDFCF9] border-[#1C1B19]/20"
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => runStep(s)}
                          className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-[8px] bg-[#EEE9DF] text-[#1C1B19] flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-medium text-[#1C1B19] truncate">
                              {String(s.step).padStart(2, "0")}. {s.label}
                            </p>
                            <p className="text-[11px] text-[#7D776F] truncate">{s.description}</p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Active Step Runner (Podcast Audio, Oral Mock Mic, Written Mock Grader) */}
              <div className="lg:col-span-7 paper-card rounded-[20px] p-5 flex flex-col min-h-[480px]">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#1C1B19]/[0.08]">
                  <div>
                    <span className="font-mono-num text-[11px] text-[#B44722] font-medium">
                      STEP {String(activeStepDef.step).padStart(2, "0")} OF 10
                    </span>
                    <h3 className="font-display text-[21px] font-medium leading-tight">
                      {activeStepDef.label}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {stepOutput && (
                      <GlassButton variant="clear" size="sm" onClick={togglePodcastAudio}>
                        {speaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {speaking ? "Stop audio" : "Listen"}
                      </GlassButton>
                    )}
                    <GlassButton
                      variant="tinted"
                      size="sm"
                      disabled={aiThinking}
                      onClick={() => runStep(activeStepDef)}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiThinking ? "Generating..." : stepOutput ? "Regenerate" : "Start step"}
                    </GlassButton>
                  </div>
                </div>

                <div className="flex-1 py-4 overflow-y-auto">
                  {aiThinking ? (
                    <div className="h-full flex items-center justify-center py-14 text-[13.5px] text-[#57534E]">
                      Preparing your {activeStepDef.label.toLowerCase()}...
                    </div>
                  ) : !stepOutput ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <activeStepDef.icon className="w-9 h-9 text-[#B44722] mb-3" />
                      <h4 className="font-display text-[19px] font-medium">
                        Ready for {activeStepDef.label}
                      </h4>
                      <p className="text-[13px] text-[#57534E] max-w-md mt-1">
                        {activeStepDef.description} Click &ldquo;Start step&rdquo; to generate this
                        session from your study plan and active notebook PDFs.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeStepDef.mode === "flashcards" &&
                      parseFlashcardsFromText(stepOutput).length > 0 ? (
                        <FlashcardDeck
                          cards={parseFlashcardsFromText(stepOutput)}
                          onComplete={() => {
                            if (!activePlan.completedSteps.includes(activeStepDef.step)) {
                              toggleExamPlanStep(activePlan.id, activeStepDef.step);
                            }
                          }}
                        />
                      ) : (
                        <div className="rounded-[16px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] p-4 sm:p-5">
                          <RichStudyText content={stepOutput} />
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-[12px] text-[#7D776F]">
                          Finished reviewing this step?
                        </span>
                        <GlassButton
                          variant={
                            activePlan.completedSteps.includes(activeStepDef.step) ? "clear" : "tinted"
                          }
                          size="sm"
                          onClick={() => toggleExamPlanStep(activePlan.id, activeStepDef.step)}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {activePlan.completedSteps.includes(activeStepDef.step)
                            ? "Completed"
                            : "Mark step mastered"}
                        </GlassButton>
                      </div>
                    </div>
                  )}
                </div>

                {/* Oral / Written Mock Exam Answer Bar */}
                {(activeStepDef.step === 7 || activeStepDef.step === 9 || activeStepDef.step === 10) && (
                  <form
                    onSubmit={submitMockResponse}
                    className="pt-3 border-t border-[#1C1B19]/[0.08] flex items-center gap-2"
                  >
                    {activeStepDef.step === 9 && (
                      <button
                        type="button"
                        onClick={startVoiceAnswer}
                        className={`p-2.5 rounded-[12px] border cursor-pointer transition-colors ${
                          listening
                            ? "bg-[#B33629] text-white border-[#B33629]"
                            : "bg-[#FDFCF9] text-[#1C1B19] border-[#1C1B19]/[0.14]"
                        }`}
                        title="Speak your oral mock answer"
                      >
                        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                    )}
                    <input
                      type="text"
                      value={mockAnswer}
                      onChange={(e) => setMockAnswer(e.target.value)}
                      placeholder={
                        activeStepDef.step === 9
                          ? "Speak with the mic or type your oral exam answer..."
                          : "Write your exam answer here for instant rubric grading..."
                      }
                      className="flex-1 px-3.5 py-2.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.14] text-[13.5px] focus:outline-none focus:border-[#B44722]"
                    />
                    <GlassButton
                      variant="tinted"
                      size="sm"
                      type="submit"
                      disabled={aiThinking || !mockAnswer.trim()}
                    >
                      <Send className="w-3.5 h-3.5" />
                      Grade
                    </GlassButton>
                  </form>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Plan Modal */}
      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Exam Prep study plan"
        subtitle="Set your exam date and target grade to generate your 10-step mastery path."
      >
        <form onSubmit={handleCreatePlan} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">
              Exam or topic title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Calculus & Differentiation Midterm"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Exam date</label>
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">
                Target grade
              </label>
              <select
                value={targetGrade}
                onChange={(e) => setTargetGrade(e.target.value)}
                className="w-full px-2.5 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              >
                {["A1", "B2", "B3", "C4", "C5"].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">
              Key topics, pasted notes, or links (optional)
            </label>
            <textarea
              rows={3}
              value={materialNotes}
              onChange={(e) => setMaterialNotes(e.target.value)}
              placeholder="Paste syllabus subtopics, formulas, or weak areas you want prioritized..."
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="tinted">
              Generate 10-step plan
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}
