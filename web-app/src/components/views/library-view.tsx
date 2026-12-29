"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Plus,
  Search,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  APPLE_EASE,
  GlassButton,
  GlassModal,
  LiquidGlassTabs,
  LiveBadge,
  SubjectPill,
} from "@/components/glass-ui";
import {
  CURATED_PDFS,
  CURATED_QUIZ_BANKS,
  CuratedPdfPack,
  QuizQuestion,
  SUBJECTS,
} from "@/data/curriculum";
import { useEduClass } from "@/lib/educlass-store";

interface LibraryViewProps {
  initialSubTab?: string;
  onOpenInAi: (pdfId: string, prompt: string) => void;
}

interface ActiveQuiz {
  roomKey: string;
  title: string;
  subjectId: string;
  secondsPerQuestion: number;
  questions: QuizQuestion[];
}

export function LibraryView({ initialSubTab = "pdfs", onOpenInAi }: LibraryViewProps) {
  const {
    currentPrefs,
    togglePrefItem,
    customQuizRooms,
    createQuizRoom,
    submitQuizScore,
    getLeaderboard,
  } = useEduClass();

  const [subTab, setSubTab] = useState(initialSubTab);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [readingPdf, setReadingPdf] = useState<CuratedPdfPack | null>(null);
  const [readerPage, setReaderPage] = useState(0);

  // Interactive Quiz Runner state
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);

  // Host Custom Quiz Room modal
  const [hostOpen, setHostOpen] = useState(false);
  const [hostTitle, setHostTitle] = useState("");
  const [hostSubject, setHostSubject] = useState("core_maths");
  const [hostTopic, setHostTopic] = useState("");
  const [hostPrompt, setHostPrompt] = useState("");
  const [hostOptA, setHostOptA] = useState("");
  const [hostOptB, setHostOptB] = useState("");
  const [hostOptC, setHostOptC] = useState("");
  const [hostOptD, setHostOptD] = useState("");
  const [hostCorrect, setHostCorrect] = useState(0);
  const [hostExplain, setHostExplain] = useState("");

  useEffect(() => {
    if (!activeQuiz || answered || finished) return;
    if (secondsLeft <= 0) {
      setAnswered(true);
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [activeQuiz, answered, finished, secondsLeft]);

  function startQuiz(quiz: ActiveQuiz) {
    setActiveQuiz(quiz);
    setQIndex(0);
    setSelectedOpt(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
    setSecondsLeft(quiz.secondsPerQuestion);
  }

  function pickOption(idx: number) {
    if (!activeQuiz || answered) return;
    setSelectedOpt(idx);
    setAnswered(true);
    if (activeQuiz.questions[qIndex].correctIndex === idx) {
      setScore((s) => s + 1);
    }
  }

  function nextQuestion() {
    if (!activeQuiz) return;
    if (qIndex + 1 >= activeQuiz.questions.length) {
      submitQuizScore(activeQuiz.roomKey, score, activeQuiz.questions.length);
      setFinished(true);
      return;
    }
    setQIndex((i) => i + 1);
    setSelectedOpt(null);
    setAnswered(false);
    setSecondsLeft(activeQuiz.secondsPerQuestion);
  }

  function handleHostQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!hostTitle.trim() || !hostPrompt.trim()) return;
    const room = createQuizRoom({
      title: hostTitle,
      subjectId: hostSubject,
      topicArea: hostTopic || "Student-hosted WASSCE room",
      secondsPerQuestion: 30,
      questions: [
        {
          prompt: hostPrompt.trim(),
          options: [
            hostOptA.trim() || "Option A",
            hostOptB.trim() || "Option B",
            hostOptC.trim() || "Option C",
            hostOptD.trim() || "Option D",
          ],
          correctIndex: hostCorrect,
          explanation: hostExplain.trim() || "Hosted by classmate on EDUCLASS.",
          yearTag: "Custom Room",
        },
      ],
    });
    setHostOpen(false);
    setHostTitle("");
    setHostTopic("");
    setHostPrompt("");
    setHostOptA("");
    setHostOptB("");
    setHostOptC("");
    setHostOptD("");
    setHostExplain("");
    if (room) {
      startQuiz({
        roomKey: room.id,
        title: room.title,
        subjectId: room.subjectId,
        secondsPerQuestion: room.secondsPerQuestion,
        questions: room.questions,
      });
    }
  }

  const filteredPdfs = CURATED_PDFS.filter((p) => {
    if (subjectFilter !== "all" && p.subjectId !== subjectFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.subtitle.toLowerCase().includes(q) ||
      p.subjectId.toLowerCase().includes(q)
    );
  });

  const allQuizRooms = [
    ...customQuizRooms.map((r) => ({
      roomKey: r.id,
      title: r.title,
      subjectId: r.subjectId,
      topicArea: r.topicArea,
      secondsPerQuestion: r.secondsPerQuestion,
      questions: r.questions,
      hostBadge: `Hosted by ${r.hostName}`,
    })),
    ...CURATED_QUIZ_BANKS.map((b) => ({
      roomKey: b.id,
      title: b.title,
      subjectId: b.subjectId,
      topicArea: b.topicArea,
      secondsPerQuestion: b.secondsPerQuestion,
      questions: b.questions,
      hostBadge: "WASSCE Objective Bank",
    })),
  ].filter((r) => subjectFilter === "all" || r.subjectId === subjectFilter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-5 pb-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src={subTab === "pdfs" ? "/icons/notebook.png" : "/icons/quiz.png"}
            alt=""
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-[26px] font-medium leading-tight">
              Library & Live Quizzes
            </h1>
            <p className="text-[13px] text-[#57534E]">
              Downloadable WASSCE PDF study packs & timed rooms with real-UID leaderboards
            </p>
          </div>
        </div>
        <LiquidGlassTabs
          layoutId="library-sub-tabs"
          value={subTab}
          onChange={setSubTab}
          items={[
            { id: "pdfs", label: "PDF Library", count: CURATED_PDFS.length },
            { id: "quizzes", label: "Live Quizzes", count: allQuizRooms.length },
          ]}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {subTab === "pdfs" && (
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#7D776F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject or topic (Calculus, Genetics, Harmattan)..."
              className="w-full pl-10 pr-4 py-2 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.12] text-[13.5px] focus:outline-none focus:border-[#B44722]"
            />
          </div>
        )}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 flex-1">
          {[{ id: "all", label: "All" }, ...SUBJECTS].map((s) => {
            const active = subjectFilter === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSubjectFilter(s.id)}
                className={`px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                    : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.1]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        {subTab === "quizzes" && (
          <GlassButton variant="tinted" size="sm" onClick={() => setHostOpen(true)}>
            <Plus className="w-4 h-4" />
            Host quiz room
          </GlassButton>
        )}
      </div>

      {/* PDF LIBRARY */}
      {subTab === "pdfs" && (
        <div className="grid sm:grid-cols-2 gap-4">
          {filteredPdfs.map((doc) => {
            const saved = currentPrefs.savedPdfIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                className="paper-card paper-card-interactive rounded-[18px] p-4 flex items-start gap-3.5"
              >
                <div className="w-12 h-14 rounded-[12px] bg-[#EEE9DF] flex items-center justify-center shrink-0">
                  <img src="/icons/notebook.png" alt="" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <SubjectPill subjectId={doc.subjectId} compact />
                    <span className="font-mono-num text-[11px] text-[#7D776F]">
                      {doc.pageCount}p · {doc.fileSizeLabel}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-medium text-[#1C1B19]">{doc.title}</h3>
                  <p className="text-[12.5px] text-[#57534E] mt-0.5 line-clamp-2">{doc.subtitle}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <GlassButton
                      variant="clear"
                      size="sm"
                      onClick={() => {
                        setReadingPdf(doc);
                        setReaderPage(0);
                      }}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Read
                    </GlassButton>
                    <a
                      href={doc.pdfUrl}
                      download
                      onClick={() => {
                        if (!saved) togglePrefItem("savedPdfIds", doc.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12.5px] font-medium border transition-colors ${
                        saved
                          ? "bg-[#E7EFEA] text-[#2D5947] border-[#B7CFC4]"
                          : "bg-[#F6F2E9] text-[#1C1B19] border-[#1C1B19]/[0.1]"
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      {saved ? "Downloaded" : "PDF"}
                    </a>
                    <button
                      onClick={() => onOpenInAi(doc.id, `Summarize ${doc.title} for WASSCE revision`)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] bg-[#F4E6DF] text-[#B44722] text-[12.5px] font-medium cursor-pointer hover:brightness-95"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Ask AI
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIVE QUIZZES + LEADERBOARD */}
      {subTab === "quizzes" && (
        <div className="grid sm:grid-cols-2 gap-4">
          {allQuizRooms.map((room) => {
            const board = getLeaderboard(room.roomKey);
            return (
              <div
                key={room.roomKey}
                className="paper-card paper-card-interactive rounded-[18px] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <LiveBadge label="Live room" />
                      <SubjectPill subjectId={room.subjectId} compact />
                    </div>
                    <span className="font-mono-num text-[11px] text-[#7D776F]">
                      {room.questions.length} Qs · {room.secondsPerQuestion}s
                    </span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#1C1B19]">{room.title}</h3>
                  <p className="text-[13px] text-[#57534E] mt-0.5">{room.topicArea}</p>
                  <p className="text-[11.5px] text-[#7D776F] mt-1">{room.hostBadge}</p>

                  {/* Real Per-UID Leaderboard Preview */}
                  <div className="mt-3.5 p-3 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.06]">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534E] mb-1.5">
                      <Trophy className="w-3.5 h-3.5 text-[#9C6E1D]" />
                      Live leaderboard ({board.length} student{board.length === 1 ? "" : "s"})
                    </div>
                    {board.length === 0 ? (
                      <p className="text-[12px] text-[#7D776F]">
                        No scores submitted yet — be the first to set the benchmark.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {board.slice(0, 3).map((entry, idx) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between text-[12px]"
                          >
                            <span className="truncate">
                              <span className="font-mono-num text-[#7D776F] mr-1.5">#{idx + 1}</span>
                              <span className="font-medium text-[#1C1B19]">{entry.studentName}</span>
                              <span className="text-[#7D776F]"> · {entry.school}</span>
                            </span>
                            <span className="font-mono-num font-medium text-[#2D5947]">
                              {entry.percentage}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <GlassButton
                    variant="tinted"
                    size="sm"
                    className="w-full"
                    onClick={() => startQuiz(room)}
                  >
                    Join quiz room
                  </GlassButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editorial PDF Reader Modal */}
      <GlassModal
        open={Boolean(readingPdf)}
        onClose={() => setReadingPdf(null)}
        title={readingPdf?.title ?? ""}
        subtitle={
          readingPdf
            ? `${readingPdf.wassceTag} · Page ${readerPage + 1} of ${readingPdf.sections.length}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {readingPdf && (
          <div className="space-y-4">
            <div className="rounded-[16px] bg-[#FDFCF9] border border-[#1C1B19]/[0.1] overflow-hidden">
              <div className="h-1.5 bg-[#B44722]" />
              <div className="p-5 space-y-3">
                <h4 className="font-display text-[20px] font-medium">
                  {readingPdf.sections[readerPage]?.heading}
                </h4>
                {readingPdf.sections[readerPage]?.paragraphs.map((p) => (
                  <p key={p} className="text-[14px] text-[#1C1B19] leading-relaxed">
                    {p}
                  </p>
                ))}
                <div className="p-3.5 rounded-[12px] bg-[#F6F2E9] border-l-[3px] border-[#2D5947]">
                  <p className="text-[11px] font-medium text-[#2D5947] mb-1">
                    Worked WASSCE example
                  </p>
                  <p className="text-[13px] text-[#1C1B19] whitespace-pre-wrap">
                    {readingPdf.sections[readerPage]?.workedExample}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <GlassButton
                  variant="clear"
                  size="sm"
                  disabled={readerPage === 0}
                  onClick={() => setReaderPage((p) => p - 1)}
                >
                  Previous
                </GlassButton>
                <GlassButton
                  variant="clear"
                  size="sm"
                  disabled={readerPage >= readingPdf.sections.length - 1}
                  onClick={() => setReaderPage((p) => p + 1)}
                >
                  Next
                </GlassButton>
              </div>
              <div className="flex gap-2">
                <a
                  href={readingPdf.pdfUrl}
                  download
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] glass-panel text-[13px] font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </a>
                <GlassButton
                  variant="tinted"
                  size="sm"
                  onClick={() => {
                    const d = readingPdf;
                    setReadingPdf(null);
                    onOpenInAi(d.id, `Explain the worked example in ${d.title}`);
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Study in AI
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Interactive Timed Quiz Runner Modal */}
      <GlassModal
        open={Boolean(activeQuiz)}
        onClose={() => setActiveQuiz(null)}
        title={activeQuiz?.title ?? ""}
        subtitle={
          activeQuiz && !finished
            ? `Question ${qIndex + 1} of ${activeQuiz.questions.length}`
            : "Quiz summary & live leaderboard"
        }
        maxWidthClass="max-w-xl"
      >
        {activeQuiz && !finished && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <SubjectPill subjectId={activeQuiz.subjectId} compact />
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] font-mono-num text-[12px] font-medium ${
                  secondsLeft <= 8 ? "bg-[#F7E5E2] text-[#B33629]" : "bg-[#EEE9DF] text-[#1C1B19]"
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                {secondsLeft}s
              </span>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08]">
              <p className="text-[11px] font-medium text-[#B44722] mb-1">
                {activeQuiz.questions[qIndex].yearTag}
              </p>
              <p className="font-display text-[19px] font-medium leading-snug">
                {activeQuiz.questions[qIndex].prompt}
              </p>
            </div>

            <div className="space-y-2.5">
              {activeQuiz.questions[qIndex].options.map((opt, idx) => {
                const isCorrect = activeQuiz.questions[qIndex].correctIndex === idx;
                const isSel = selectedOpt === idx;
                let cls = "bg-[#FDFCF9] border-[#1C1B19]/[0.1]";
                if (answered) {
                  if (isCorrect) cls = "bg-[#E7EFEA] border-[#2D5947]";
                  else if (isSel) cls = "bg-[#F7E5E2] border-[#B33629]";
                }
                return (
                  <button
                    key={opt}
                    disabled={answered}
                    onClick={() => pickOption(idx)}
                    className={`w-full p-3.5 rounded-[12px] border text-left flex items-center gap-3 cursor-pointer transition-colors ${cls}`}
                  >
                    <span className="w-7 h-7 rounded-[8px] bg-[#EEE9DF] flex items-center justify-center font-mono-num text-[12px] font-medium shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-[14px] font-medium flex-1">{opt}</span>
                    {answered && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#2D5947]" />}
                    {answered && isSel && !isCorrect && (
                      <XCircle className="w-4 h-4 text-[#B33629]" />
                    )}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-[12px] bg-[#EEE9DF] text-[13px] text-[#1C1B19]">
                  <p className="font-medium text-[#2D5947] text-[12px] mb-1">
                    WAEC marking explanation
                  </p>
                  {activeQuiz.questions[qIndex].explanation}
                </div>
                <GlassButton variant="tinted" className="w-full" onClick={nextQuestion}>
                  {qIndex + 1 >= activeQuiz.questions.length ? "Finish & post to leaderboard" : "Next question"}
                </GlassButton>
              </div>
            )}
          </div>
        )}

        {activeQuiz && finished && (
          <div className="space-y-5 text-center">
            <img src="/images/quiz_spot.png" alt="" className="w-28 h-28 mx-auto object-contain" />
            <div>
              <p className="font-display text-[32px] font-medium">
                {score} / {activeQuiz.questions.length} (
                {Math.round((score / activeQuiz.questions.length) * 100)}%)
              </p>
              <p className="text-[13.5px] text-[#2D5947] font-medium mt-1">
                Score recorded under your student UID
              </p>
            </div>

            <div className="text-left p-4 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08]">
              <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#57534E] mb-2">
                <Award className="w-4 h-4 text-[#9C6E1D]" />
                Room leaderboard
              </p>
              <div className="space-y-1.5">
                {getLeaderboard(activeQuiz.roomKey).map((e, i) => (
                  <div key={e.id} className="flex items-center justify-between text-[13px]">
                    <span>
                      <span className="font-mono-num text-[#7D776F] mr-2">#{i + 1}</span>
                      <span className="font-medium">{e.studentName}</span>
                      <span className="text-[#7D776F]"> · {e.school}</span>
                    </span>
                    <span className="font-mono-num font-medium text-[#2D5947]">
                      {e.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5">
              <GlassButton variant="clear" className="flex-1" onClick={() => startQuiz(activeQuiz)}>
                Retake
              </GlassButton>
              <GlassButton
                variant="tinted"
                className="flex-1"
                onClick={() => setActiveQuiz(null)}
              >
                Done
              </GlassButton>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Host Custom Quiz Room Modal */}
      <GlassModal
        open={hostOpen}
        onClose={() => setHostOpen(false)}
        title="Host a live quiz room"
        subtitle="Create a timed room any classmate can join and compete on."
      >
        <form onSubmit={handleHostQuiz} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Room title</label>
              <input
                required
                value={hostTitle}
                onChange={(e) => setHostTitle(e.target.value)}
                placeholder="e.g. Friday E-Maths Drill"
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Subject</label>
              <select
                value={hostSubject}
                onChange={(e) => setHostSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Topic area</label>
            <input
              value={hostTopic}
              onChange={(e) => setHostTopic(e.target.value)}
              placeholder="e.g. Differentiation & Indices"
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#57534E] mb-1">Question prompt</label>
            <textarea
              required
              rows={2}
              value={hostPrompt}
              onChange={(e) => setHostPrompt(e.target.value)}
              placeholder="Enter your WASSCE objective question..."
              className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={hostOptA}
              onChange={(e) => setHostOptA(e.target.value)}
              placeholder="Option A"
              className="px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
            <input
              required
              value={hostOptB}
              onChange={(e) => setHostOptB(e.target.value)}
              placeholder="Option B"
              className="px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
            <input
              required
              value={hostOptC}
              onChange={(e) => setHostOptC(e.target.value)}
              placeholder="Option C"
              className="px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
            <input
              required
              value={hostOptD}
              onChange={(e) => setHostOptD(e.target.value)}
              placeholder="Option D"
              className="px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Correct answer</label>
              <select
                value={hostCorrect}
                onChange={(e) => setHostCorrect(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">Short explanation</label>
              <input
                value={hostExplain}
                onChange={(e) => setHostExplain(e.target.value)}
                placeholder="Why is this correct?"
                className="w-full px-3 py-2 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[13px]"
              />
            </div>
          </div>
          <GlassButton variant="tinted" type="submit" className="w-full">
            Launch quiz room
          </GlassButton>
        </form>
      </GlassModal>
    </motion.div>
  );
}
