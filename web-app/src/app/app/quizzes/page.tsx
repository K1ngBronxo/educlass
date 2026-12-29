"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, RotateCcw, Sparkles, Trophy, XCircle } from "lucide-react";
import { GlassButton } from "@/components/glass-ui";
import { RichStudyText } from "@/components/rich-study-text";
import { useEduClass } from "@/lib/educlass-store";

interface AiQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export default function AiQuizzesPage() {
  const { askEduClassAi, aiThinking, submitQuizScore, logStudyMinutes } = useEduClass();

  const [struggleInput, setStruggleInput] = useState("");
  const [secondsPerQ, setSecondsPerQ] = useState(45);
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState<AiQuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [error, setError] = useState("");

  useEffect(() => {
    if (questions.length === 0 || finished || selectedOption !== null) return;
    if (timeLeft <= 0) {
      setSelectedOption(-1);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [questions.length, finished, selectedOption, timeLeft]);

  async function handleGenerateQuiz(e: React.FormEvent) {
    e.preventDefault();
    const clean = struggleInput.trim();
    if (!clean || aiThinking) return;
    setError("");

    const raw = await askEduClassAi(clean, "quiz_json");
    if (!raw) {
      setError("Could not generate quiz right now. Please try again.");
      return;
    }

    try {
      const stripped = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(stripped) as AiQuizQuestion[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("Empty quiz");
      }
      const valid = parsed.map((q, idx) => ({
        id: String(q.id ?? `q_${idx}`),
        prompt: String(q.prompt ?? ""),
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ["A", "B", "C", "D"],
        correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,
        explanation: String(q.explanation ?? ""),
      }));
      setQuizTitle(clean);
      setQuestions(valid);
      setQIndex(0);
      setSelectedOption(null);
      setScore(0);
      setFinished(false);
      setTimeLeft(secondsPerQ);
    } catch {
      setError("AI returned an unexpected format. Try phrasing your topic clearly and generate again.");
    }
  }

  function pickOption(idx: number) {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === questions[qIndex].correctIndex) {
      setScore((s) => s + 1);
    }
  }

  function handleNext() {
    if (qIndex + 1 >= questions.length) {
      setFinished(true);
      submitQuizScore(`ai_${quizTitle.slice(0, 24)}`, score, questions.length);
      logStudyMinutes(6);
      return;
    }
    setQIndex((i) => i + 1);
    setSelectedOption(null);
    setTimeLeft(secondsPerQ);
  }

  function resetToPrompt() {
    setQuestions([]);
    setFinished(false);
    setSelectedOption(null);
    setQIndex(0);
    setScore(0);
  }

  const currentQ = questions[qIndex];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-[26px] sm:text-[30px] font-medium leading-tight">
          AI Quizzes
        </h1>
        <p className="text-[13.5px] text-[#57534E] mt-0.5">
          No preset demo quizzes. Tell EduClass AI exactly what you are struggling with and it will
          build a timed mastery quiz on the spot.
        </p>
      </div>

      {/* Prompt Builder */}
      {questions.length === 0 && (
        <form onSubmit={handleGenerateQuiz} className="paper-card rounded-[20px] p-5 sm:p-6 space-y-4">
          <div>
            <label className="block text-[13px] font-semibold text-[#1C1B19] mb-1.5">
              What topic are you struggling with?
            </label>
            <textarea
              required
              rows={3}
              value={struggleInput}
              onChange={(e) => setStruggleInput(e.target.value)}
              placeholder="e.g. I can't do Elective Maths differentiation and turning points, or Physics projectile motion equations..."
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FDFCF9] border border-[#1C1B19]/[0.14] text-[14px] focus:outline-none focus:border-[#B44722]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12.5px] text-[#57534E]">
              <Clock className="w-4 h-4" />
              <span>Timer per question:</span>
              {[30, 45, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSecondsPerQ(sec)}
                  className={`px-2.5 py-1 rounded-[8px] font-mono-num text-[12px] border cursor-pointer transition-colors ${
                    secondsPerQ === sec
                      ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                      : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.12]"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <GlassButton variant="tinted" type="submit" disabled={aiThinking || !struggleInput.trim()}>
              <Sparkles className="w-4 h-4" />
              {aiThinking ? "Building your quiz..." : "Generate AI quiz"}
            </GlassButton>
          </div>

          {error && (
            <p className="text-[12.5px] text-[#B33629] bg-[#F7E5E2] px-3 py-2 rounded-[10px]">
              {error}
            </p>
          )}
        </form>
      )}

      {/* Active Timed Quiz Runner */}
      {questions.length > 0 && !finished && currentQ && (
        <div className="paper-card rounded-[20px] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1C1B19]/[0.08]">
            <div>
              <p className="font-mono-num text-[11.5px] text-[#B44722] font-medium">
                QUESTION {qIndex + 1} OF {questions.length}
              </p>
              <p className="text-[12.5px] text-[#57534E] truncate max-w-md">{quizTitle}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] font-mono-num text-[12.5px] font-medium ${
                timeLeft <= 10 ? "bg-[#F7E5E2] text-[#B33629]" : "bg-[#EEE9DF] text-[#1C1B19]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {timeLeft}s
            </span>
          </div>

          <RichStudyText content={currentQ.prompt} className="text-[15.5px] font-medium" />

          <div className="space-y-2.5">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQ.correctIndex;
              let style = "bg-[#FDFCF9] border-[#1C1B19]/[0.12] hover:border-[#B44722]/45";
              if (selectedOption !== null) {
                if (isCorrect) style = "bg-[#E7EFEA] border-[#2D5947] text-[#2D5947]";
                else if (isSelected) style = "bg-[#F7E5E2] border-[#B33629] text-[#B33629]";
                else style = "bg-[#F6F2E9]/70 border-[#1C1B19]/[0.06] opacity-70";
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => pickOption(idx)}
                  className={`w-full text-left p-3.5 rounded-[13px] border flex items-start gap-3 cursor-pointer transition-colors ${style}`}
                >
                  <span className="font-mono-num text-[12px] font-semibold px-2 py-0.5 rounded-[6px] bg-[#EEE9DF] text-[#1C1B19] shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div className="flex-1">
                    <RichStudyText content={opt} />
                  </div>
                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-[#2D5947] shrink-0 mt-0.5" />
                  )}
                  {selectedOption !== null && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-[#B33629] shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="p-4 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] space-y-2">
              <p className="text-[12px] font-semibold text-[#2D5947]">Explanation</p>
              <RichStudyText content={currentQ.explanation} />
              <div className="pt-2 flex justify-end">
                <GlassButton variant="tinted" size="sm" onClick={handleNext}>
                  {qIndex + 1 >= questions.length ? "Finish quiz" : "Next question"}
                </GlassButton>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results Summary */}
      {finished && (
        <div className="paper-card rounded-[20px] p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-[14px] bg-[#E7EFEA] text-[#2D5947] flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-[24px] font-medium">
              You scored {score} / {questions.length} (
              {Math.round((score / Math.max(1, questions.length)) * 100)}%)
            </h2>
            <p className="text-[13px] text-[#57534E] mt-1">Topic: {quizTitle}</p>
          </div>
          <div className="flex justify-center gap-2.5 pt-2">
            <GlassButton variant="clear" onClick={resetToPrompt}>
              <RotateCcw className="w-4 h-4" />
              New topic quiz
            </GlassButton>
          </div>
        </div>
      )}
    </div>
  );
}
