"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  History,
  PenTool,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { APPLE_EASE, GlassButton } from "@/components/glass-ui";
import { useEduClass, WhiteboardStep } from "@/lib/educlass-store";

const INK_COLORS = [
  { hex: "#1C1B19", label: "Charcoal" },
  { hex: "#B44722", label: "Terracotta" },
  { hex: "#2D5947", label: "Sage" },
  { hex: "#334B69", label: "Indigo" },
];

const QUICK_PROMPTS = [
  "Why is c equal to 5 when a = 3 and b = 4?",
  "Balance photosynthesis: 6CO2 + 6H2O -> C6H12O6 + 6O2",
  "Find the turning points of y = x³ - 3x² - 9x + 5",
];

export default function WhiteboardPage() {
  const { askEduClassAi, aiThinking, myWhiteboardSessions, saveWhiteboardSession } = useEduClass();

  const [prompt, setPrompt] = useState("");
  const [steps, setSteps] = useState<WhiteboardStep[]>([
    {
      title: "1. Identify the right triangle sides",
      formula: "a = 3,  b = 4,  c = ?",
      explanation: "The legs meeting at 90 degrees are a and b; the longest side opposite the right angle is c.",
      highlight: "Hypotenuse c is always opposite 90°",
    },
    {
      title: "2. Apply the Pythagorean Theorem",
      formula: "a² + b² = c²",
      explanation: "The sum of the squares of the two legs equals the square of the hypotenuse.",
      highlight: "a² + b² = c²",
    },
    {
      title: "3. Substitute and simplify",
      formula: "3² + 4² = c²  →  9 + 16 = 25",
      explanation: "Square each side before adding them together.",
      highlight: "c² = 25",
    },
    {
      title: "4. Take the positive square root",
      formula: "c = √25 = 5",
      explanation: "Lengths are always positive, so c = 5 units.",
      highlight: "Final answer: c = 5",
    },
  ]);
  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [voiceOn, setVoiceOn] = useState(false);

  // Freehand sketch canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [inkColor, setInkColor] = useState("#1C1B19");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(320, Math.floor(rect.width));
    canvas.height = 220;
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function handlePointerUp() {
    drawingRef.current = false;
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function speakStep(step: WhiteboardStep) {
    if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${step.title}. ${step.explanation}`);
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  }

  async function runBoardExplanation(questionText: string) {
    const clean = questionText.trim();
    if (!clean) return;
    setPrompt("");
    const raw = await askEduClassAi(clean, "whiteboard_steps");
    if (!raw) return;

    let parsed: WhiteboardStep[] = [];
    try {
      const stripped = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const arr = JSON.parse(stripped) as WhiteboardStep[];
      if (Array.isArray(arr) && arr.length > 0) {
        parsed = arr.map((s, i) => ({
          title: String(s.title ?? `Step ${i + 1}`),
          formula: String(s.formula ?? ""),
          explanation: String(s.explanation ?? ""),
          highlight: String(s.highlight ?? ""),
        }));
      }
    } catch {
      parsed = [
        {
          title: "1. Board Walkthrough",
          formula: clean.slice(0, 65),
          explanation: raw.slice(0, 320),
          highlight: "Review each step carefully",
        },
      ];
    }

    if (parsed.length > 0) {
      setSteps(parsed);
      setVisibleCount(1);
      saveWhiteboardSession(clean, parsed);
      speakStep(parsed[0]);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium leading-tight">
            Interactive Whiteboard
          </h1>
          <p className="text-[13.5px] text-[#57534E] mt-0.5">
            Watch formulas and explanations take shape step by step, and sketch your own working.
          </p>
        </div>

        <GlassButton
          variant={voiceOn ? "tinted" : "clear"}
          size="sm"
          onClick={() => {
            if (voiceOn && typeof window !== "undefined" && "speechSynthesis" in window) {
              window.speechSynthesis.cancel();
            }
            setVoiceOn((v) => !v);
          }}
        >
          {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {voiceOn ? "Voice explanation on" : "Voice explanation off"}
        </GlassButton>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={aiThinking}
            onClick={() => runBoardExplanation(q)}
            className="px-3 py-1.5 rounded-[10px] bg-[#FDFCF9] border border-[#1C1B19]/[0.1] hover:border-[#B44722]/40 text-[12px] text-[#57534E] hover:text-[#1C1B19] cursor-pointer transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Main Dotted Whiteboard */}
        <div className="lg:col-span-8 space-y-4">
          <div
            className="rounded-[22px] border border-[#1C1B19]/[0.11] bg-[#FDFCF9] p-5 sm:p-6 space-y-4 shadow-[0_14px_34px_-18px_rgba(28,27,25,0.16)]"
            style={{
              backgroundImage: "radial-gradient(rgba(28,27,25,0.09) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#2D5947] bg-[#E7EFEA] px-2.5 py-1 rounded-[8px]">
                <Sparkles className="w-3.5 h-3.5" />
                Step {Math.min(visibleCount, steps.length)} of {steps.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={visibleCount <= 1}
                  onClick={() => setVisibleCount((c) => Math.max(1, c - 1))}
                  className="p-1.5 rounded-[8px] bg-[#F6F2E9] border border-[#1C1B19]/[0.1] disabled:opacity-40 cursor-pointer"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={visibleCount >= steps.length}
                  onClick={() => {
                    const next = Math.min(steps.length, visibleCount + 1);
                    setVisibleCount(next);
                    if (steps[next - 1]) speakStep(steps[next - 1]);
                  }}
                  className="p-1.5 rounded-[8px] bg-[#F6F2E9] border border-[#1C1B19]/[0.1] disabled:opacity-40 cursor-pointer"
                  aria-label="Next step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {aiThinking ? (
              <div className="py-16 text-center text-[13.5px] text-[#57534E]">
                Drawing step-by-step explanation on the board...
              </div>
            ) : (
              <div className="space-y-3">
                {steps.slice(0, visibleCount).map((step, idx) => (
                  <motion.div
                    key={`${step.title}-${idx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: APPLE_EASE }}
                    className="rounded-[16px] bg-[#FDFCF9]/95 border border-[#1C1B19]/[0.09] p-4"
                  >
                    <p className="text-[12px] font-semibold text-[#57534E]">{step.title}</p>
                    {step.formula && (
                      <p className="font-mono-num text-[17px] sm:text-[19px] font-medium text-[#1C1B19] mt-1.5">
                        {step.formula}
                      </p>
                    )}
                    <p className="text-[13.5px] text-[#57534E] mt-1.5 leading-relaxed">
                      {step.explanation}
                    </p>
                    {step.highlight && (
                      <span className="inline-block mt-2 px-2.5 py-0.5 rounded-[7px] bg-[#F4E6DF] text-[#B44722] text-[11.5px] font-medium">
                        {step.highlight}
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {/* Ask / Follow-up Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runBoardExplanation(prompt);
              }}
              className="pt-2 flex gap-2"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask a question to draw on the board (e.g. Derive the quadratic formula)..."
                className="flex-1 px-3.5 py-2.5 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.14] text-[13.5px] focus:outline-none focus:border-[#B44722]"
              />
              <GlassButton variant="tinted" type="submit" disabled={aiThinking || !prompt.trim()}>
                <Send className="w-4 h-4" />
                Draw
              </GlassButton>
            </form>
          </div>

          {/* Freehand Pencil Scratchpad */}
          <div className="paper-card rounded-[18px] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1B19]">
                <PenTool className="w-3.5 h-3.5 text-[#B44722]" />
                Your pencil scratchpad
              </span>
              <div className="flex items-center gap-2">
                {INK_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setInkColor(c.hex)}
                    className="w-5 h-5 rounded-full cursor-pointer"
                    style={{
                      backgroundColor: c.hex,
                      boxShadow: inkColor === c.hex ? `0 0 0 2px #FDFCF9, 0 0 0 3.5px ${c.hex}` : undefined,
                    }}
                  />
                ))}
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] bg-[#EEE9DF] text-[11.5px] text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="w-full h-[220px] rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] touch-none cursor-crosshair"
            />
          </div>
        </div>

        {/* Saved Boards Rail */}
        <div className="lg:col-span-4 paper-card rounded-[18px] p-4 space-y-3 h-fit">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#57534E]" />
            <h2 className="text-[14px] font-semibold text-[#1C1B19]">Saved whiteboards</h2>
          </div>

          {myWhiteboardSessions.length === 0 ? (
            <p className="text-[12.5px] text-[#7D776F] leading-relaxed">
              Every whiteboard explanation you generate is saved here automatically so you can
              revisit it before exams.
            </p>
          ) : (
            <div className="space-y-2">
              {myWhiteboardSessions.map((wb) => (
                <button
                  key={wb.id}
                  type="button"
                  onClick={() => {
                    setSteps(wb.steps);
                    setVisibleCount(wb.steps.length);
                  }}
                  className="w-full text-left p-3 rounded-[12px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] hover:border-[#1C1B19]/20 cursor-pointer transition-colors"
                >
                  <p className="text-[13px] font-medium text-[#1C1B19] line-clamp-2">{wb.prompt}</p>
                  <p className="font-mono-num text-[11px] text-[#7D776F] mt-1">
                    {wb.steps.length} steps
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
