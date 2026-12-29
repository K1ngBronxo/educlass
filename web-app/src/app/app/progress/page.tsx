"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  Flame,
  Gamepad2,
  Microscope,
  RotateCcw,
  Timer,
  TrendingUp,
} from "lucide-react";
import { GlassButton, LiquidGlassTabs } from "@/components/glass-ui";
import { useEduClass } from "@/lib/educlass-store";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface CellPart {
  id: string;
  name: string;
  role: string;
  examTip: string;
}

const PLANT_CELL_PARTS: CellPart[] = [
  {
    id: "vacuole",
    name: "Central Vacuole",
    role: "Stores cell sap, water, and nutrients while maintaining turgor pressure against the cell wall.",
    examTip: "In osmosis questions, plasmolysis happens when water leaves the central vacuole.",
  },
  {
    id: "chloroplast",
    name: "Chloroplast",
    role: "Contains chlorophyll pigments that absorb light energy for photosynthesis (6CO2 + 6H2O -> C6H12O6 + 6O2).",
    examTip: "Double-membrane organelle with thylakoid stacks (grana) for light-dependent reactions.",
  },
  {
    id: "nucleus",
    name: "Nucleus",
    role: "Controls cell activities and houses chromosomal DNA used during mitosis and protein synthesis.",
    examTip: "Surrounded by a nuclear envelope with pores for mRNA transport.",
  },
  {
    id: "wall",
    name: "Cellulose Cell Wall",
    role: "Rigid outer layer that provides structural shape and prevents the plant cell from bursting in hypotonic solutions.",
    examTip: "Freely permeable, unlike the selectively permeable plasma membrane underneath it.",
  },
  {
    id: "mitochondria",
    name: "Mitochondrion",
    role: "Site of aerobic cellular respiration, releasing ATP energy for active transport and growth.",
    examTip: "Inner membrane folds (cristae) increase surface area for ATP production.",
  },
];

interface PuzzleItem {
  question: string;
  options: string[];
  answerIdx: number;
  hint: string;
}

const BRAIN_PUZZLES: PuzzleItem[] = [
  {
    question: "Next number in sequence: 3, 6, 12, 24, ?",
    options: ["36", "48", "42", "54"],
    answerIdx: 1,
    hint: "Each term doubles (×2).",
  },
  {
    question: "If 3x − 5 = 16, what is x?",
    options: ["5", "6", "7", "8"],
    answerIdx: 2,
    hint: "Add 5 to get 3x = 21, then divide by 3.",
  },
  {
    question: "Quick logic: A right triangle has legs 6 and 8. Hypotenuse?",
    options: ["9", "10", "12", "14"],
    answerIdx: 1,
    hint: "6² + 8² = 36 + 64 = 100, √100 = 10.",
  },
  {
    question: "Next term: 2, 5, 10, 17, 26, ?",
    options: ["35", "37", "39", "41"],
    answerIdx: 1,
    hint: "Pattern is n² + 1 (6² + 1 = 37).",
  },
  {
    question: "If 20% of a number is 15, what is the number?",
    options: ["60", "70", "75", "80"],
    answerIdx: 2,
    hint: "20% is 1/5, so multiply 15 by 5.",
  },
];

export default function ProgressAndLabsPage() {
  const { streakDays, weeklyMinutes, myExamPlans, logStudyMinutes } = useEduClass();

  const [labTab, setLabTab] = useState<"cell" | "physics">("cell");
  const [selectedPart, setSelectedPart] = useState<CellPart>(PLANT_CELL_PARTS[0]);

  // Projectile motion physics lab state
  const [angleDeg, setAngleDeg] = useState(45);
  const [velocity, setVelocity] = useState(28);

  const physics = useMemo(() => {
    const g = 9.81;
    const rad = (angleDeg * Math.PI) / 180;
    const vx = velocity * Math.cos(rad);
    const vy = velocity * Math.sin(rad);
    const flightTime = (2 * vy) / g;
    const maxHeight = (vy * vy) / (2 * g);
    const range = vx * flightTime;

    const pts: string[] = [];
    const maxRangeScale = 260;
    const maxHeightScale = 130;
    for (let i = 0; i <= 32; i++) {
      const t = (flightTime * i) / 32;
      const x = vx * t;
      const y = vy * t - 0.5 * g * t * t;
      const sx = 24 + (x / maxRangeScale) * 320;
      const sy = 156 - (Math.max(0, y) / maxHeightScale) * 124;
      pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    return {
      flightTime: flightTime.toFixed(2),
      maxHeight: maxHeight.toFixed(1),
      range: range.toFixed(1),
      pathPoints: pts.join(" "),
    };
  }, [angleDeg, velocity]);

  // Brain game state
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const currentPuzzle = BRAIN_PUZZLES[puzzleIdx % BRAIN_PUZZLES.length];

  const totalWeekMins = weeklyMinutes.reduce((a, b) => a + b, 0);
  const maxDayMins = Math.max(20, ...weeklyMinutes);
  const avgMastery = myExamPlans.length
    ? Math.round(
        (myExamPlans.reduce((acc, p) => acc + p.completedSteps.length * 10, 0) / myExamPlans.length),
      )
    : 0;

  function handleAnswer(idx: number) {
    if (answered !== null) return;
    setAnswered(idx);
    if (idx === currentPuzzle.answerIdx) {
      setScore((s) => s + 10);
      logStudyMinutes(1);
    }
  }

  function nextPuzzle() {
    setAnswered(null);
    setPuzzleIdx((i) => i + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] sm:text-[30px] font-medium leading-tight">
          Play & Progress
        </h1>
        <p className="text-[13.5px] text-[#57534E] mt-0.5">
          Track your daily study streak, explore interactive science labs, and recharge with quick
          brain games.
        </p>
      </div>

      {/* Top Row: Streak Flame + 7-Day Learning Time Analytics */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 paper-card rounded-[20px] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B44722]">
                <Flame className="w-4 h-4" />
                Active study streak
              </span>
              <p className="font-display text-[36px] font-medium leading-none mt-2">
                {streakDays} {streakDays === 1 ? "day" : "days"}
              </p>
              <p className="text-[12.5px] text-[#57534E] mt-1">
                Study a few minutes daily to keep your flame growing.
              </p>
            </div>
            <div className="w-11 h-11 rounded-[14px] bg-[#F4E6DF] text-[#B44722] flex items-center justify-center">
              <Flame className="w-6 h-6" />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAYS.map((d, i) => {
              const active = (weeklyMinutes[i] ?? 0) > 0;
              return (
                <div key={d} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-8 h-8 rounded-[10px] flex items-center justify-center text-[11px] font-medium ${
                      active
                        ? "bg-[#B44722] text-[#FDFCF9]"
                        : "bg-[#EEE9DF] text-[#7D776F]"
                    }`}
                  >
                    {active ? <Flame className="w-3.5 h-3.5" /> : d[0]}
                  </div>
                  <span className="text-[10.5px] text-[#7D776F]">{d}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#1C1B19]/[0.07] flex items-center justify-between text-[12px]">
            <span className="inline-flex items-center gap-1.5 text-[#2D5947] font-medium">
              <Award className="w-4 h-4" />
              Exam readiness
            </span>
            <span className="font-mono-num text-[#1C1B19] font-medium">{avgMastery}% avg mastery</span>
          </div>
        </section>

        <section className="lg:col-span-7 paper-card rounded-[20px] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2D5947]">
                <TrendingUp className="w-4 h-4" />
                Learning time · Last 7 days
              </span>
              <p className="font-mono-num text-[22px] font-medium text-[#1C1B19] mt-0.5">
                {totalWeekMins} min total
              </p>
            </div>
            <span className="text-[11.5px] px-2.5 py-1 rounded-[8px] bg-[#E7EFEA] text-[#2D5947] font-medium">
              Auto-tracked
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-[150px] pt-4">
            {DAYS.map((day, idx) => {
              const mins = weeklyMinutes[idx] ?? 0;
              const barPct = Math.max(10, Math.round((mins / maxDayMins) * 100));
              return (
                <div key={day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono-num text-[10.5px] text-[#7D776F]">{mins}m</span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-[8px] bg-[#2D5947]/85 transition-[height] duration-300"
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#57534E] font-medium">{day}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Row: Interactive Science Labs + Quick Brain Game */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Interactive Concept Lab */}
        <section className="lg:col-span-7 paper-card rounded-[20px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Microscope className="w-4 h-4 text-[#334B69]" />
              <h2 className="text-[15px] font-semibold text-[#1C1B19]">Interactive Concept Lab</h2>
            </div>
            <LiquidGlassTabs
              layoutId="lab-tabs"
              value={labTab}
              onChange={(v) => setLabTab(v as "cell" | "physics")}
              items={[
                { id: "cell", label: "Plant Cell" },
                { id: "physics", label: "Projectile Lab" },
              ]}
            />
          </div>

          {labTab === "cell" ? (
            <div className="grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-6 bg-[#F6F2E9] rounded-[16px] p-3 border border-[#1C1B19]/[0.08]">
                <svg viewBox="0 0 240 200" className="w-full h-auto">
                  {/* Cell Wall */}
                  <rect
                    x="14"
                    y="14"
                    width="212"
                    height="172"
                    rx="28"
                    fill="#E7EFEA"
                    stroke={selectedPart.id === "wall" ? "#B44722" : "#2D5947"}
                    strokeWidth={selectedPart.id === "wall" ? "5" : "3"}
                    className="cursor-pointer"
                    onClick={() => setSelectedPart(PLANT_CELL_PARTS[3])}
                  />
                  {/* Central Vacuole */}
                  <ellipse
                    cx="132"
                    cy="104"
                    rx="64"
                    ry="46"
                    fill="#E7ECF2"
                    stroke={selectedPart.id === "vacuole" ? "#B44722" : "#334B69"}
                    strokeWidth={selectedPart.id === "vacuole" ? "3.5" : "2"}
                    className="cursor-pointer"
                    onClick={() => setSelectedPart(PLANT_CELL_PARTS[0])}
                  />
                  <text x="132" y="108" textAnchor="middle" fontSize="10" fill="#334B69" fontWeight="600">
                    Vacuole
                  </text>
                  {/* Nucleus */}
                  <circle
                    cx="60"
                    cy="64"
                    r="22"
                    fill="#F0E7ED"
                    stroke={selectedPart.id === "nucleus" ? "#B44722" : "#633D58"}
                    strokeWidth={selectedPart.id === "nucleus" ? "3.5" : "2"}
                    className="cursor-pointer"
                    onClick={() => setSelectedPart(PLANT_CELL_PARTS[2])}
                  />
                  <text x="60" y="68" textAnchor="middle" fontSize="9.5" fill="#633D58" fontWeight="600">
                    Nucleus
                  </text>
                  {/* Chloroplast */}
                  <ellipse
                    cx="56"
                    cy="132"
                    rx="19"
                    ry="11"
                    fill="#2D5947"
                    stroke={selectedPart.id === "chloroplast" ? "#B44722" : "#1C1B19"}
                    strokeWidth={selectedPart.id === "chloroplast" ? "3" : "1"}
                    className="cursor-pointer"
                    onClick={() => setSelectedPart(PLANT_CELL_PARTS[1])}
                  />
                  {/* Mitochondrion */}
                  <ellipse
                    cx="188"
                    cy="48"
                    rx="17"
                    ry="9"
                    fill="#B44722"
                    stroke={selectedPart.id === "mitochondria" ? "#1C1B19" : "transparent"}
                    strokeWidth="2.5"
                    className="cursor-pointer"
                    onClick={() => setSelectedPart(PLANT_CELL_PARTS[4])}
                  />
                </svg>
              </div>
              <div className="sm:col-span-6 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {PLANT_CELL_PARTS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPart(p)}
                      className={`px-2 py-1 rounded-[7px] text-[11px] font-medium cursor-pointer border transition-colors ${
                        selectedPart.id === p.id
                          ? "bg-[#1C1B19] text-[#FDFCF9] border-[#1C1B19]"
                          : "bg-[#FDFCF9] text-[#57534E] border-[#1C1B19]/[0.12]"
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="p-3.5 rounded-[14px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] space-y-1.5">
                  <h3 className="text-[14px] font-semibold text-[#1C1B19]">{selectedPart.name}</h3>
                  <p className="text-[12.5px] text-[#57534E] leading-relaxed">{selectedPart.role}</p>
                  <p className="text-[11.5px] text-[#2D5947] font-medium pt-1">
                    Exam tip: {selectedPart.examTip}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="bg-[#F6F2E9] rounded-[16px] p-3 border border-[#1C1B19]/[0.08]">
                <svg viewBox="0 0 360 170" className="w-full h-auto">
                  <line x1="24" y1="156" x2="344" y2="156" stroke="rgba(28,27,25,0.22)" strokeWidth="1.5" />
                  <line x1="24" y1="20" x2="24" y2="156" stroke="rgba(28,27,25,0.22)" strokeWidth="1.5" />
                  <polyline
                    fill="none"
                    stroke="#B44722"
                    strokeWidth="3"
                    strokeLinecap="round"
                    points={physics.pathPoints}
                  />
                </svg>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-[12px] text-[#57534E] space-y-1">
                  <span className="flex justify-between">
                    <span>Launch angle</span>
                    <span className="font-mono-num text-[#1C1B19] font-medium">{angleDeg}°</span>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={80}
                    value={angleDeg}
                    onChange={(e) => setAngleDeg(Number(e.target.value))}
                    className="w-full accent-[#B44722]"
                  />
                </label>
                <label className="text-[12px] text-[#57534E] space-y-1">
                  <span className="flex justify-between">
                    <span>Initial speed (u)</span>
                    <span className="font-mono-num text-[#1C1B19] font-medium">{velocity} m/s</span>
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    value={velocity}
                    onChange={(e) => setVelocity(Number(e.target.value))}
                    className="w-full accent-[#B44722]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-[12px] bg-[#F6F2E9]">
                  <p className="text-[10.5px] text-[#7D776F]">Max Height</p>
                  <p className="font-mono-num text-[14px] font-medium">{physics.maxHeight} m</p>
                </div>
                <div className="p-2.5 rounded-[12px] bg-[#F6F2E9]">
                  <p className="text-[10.5px] text-[#7D776F]">Range</p>
                  <p className="font-mono-num text-[14px] font-medium">{physics.range} m</p>
                </div>
                <div className="p-2.5 rounded-[12px] bg-[#F6F2E9]">
                  <p className="text-[10.5px] text-[#7D776F]">Flight Time</p>
                  <p className="font-mono-num text-[14px] font-medium">{physics.flightTime} s</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Brain Break Game */}
        <section className="lg:col-span-5 paper-card rounded-[20px] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-[#B44722]" />
              <h2 className="text-[15px] font-semibold text-[#1C1B19]">Logic Sprint Break</h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#F4E6DF] text-[#B44722] font-mono-num text-[12px] font-medium">
              <Timer className="w-3.5 h-3.5" />
              {score} pts
            </span>
          </div>

          <div className="p-4 rounded-[16px] bg-[#F6F2E9] border border-[#1C1B19]/[0.08] space-y-3">
            <p className="text-[14.5px] font-medium text-[#1C1B19]">{currentPuzzle.question}</p>
            <div className="grid grid-cols-2 gap-2">
              {currentPuzzle.options.map((opt, idx) => {
                const isSelected = answered === idx;
                const isCorrect = idx === currentPuzzle.answerIdx;
                let style = "bg-[#FDFCF9] border-[#1C1B19]/[0.12] text-[#1C1B19]";
                if (answered !== null) {
                  if (isCorrect) style = "bg-[#E7EFEA] border-[#2D5947] text-[#2D5947]";
                  else if (isSelected) style = "bg-[#F7E5E2] border-[#B33629] text-[#B33629]";
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleAnswer(idx)}
                    className={`py-2.5 px-3 rounded-[10px] border text-[13.5px] font-mono-num font-medium cursor-pointer transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {answered !== null && (
              <p className="text-[12px] text-[#57534E] pt-1">{currentPuzzle.hint}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setAnswered(null);
                setPuzzleIdx(0);
              }}
              className="inline-flex items-center gap-1.5 text-[12px] text-[#7D776F] hover:text-[#1C1B19] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset score
            </button>
            <GlassButton variant="tinted" size="sm" onClick={nextPuzzle}>
              Next puzzle
            </GlassButton>
          </div>
        </section>
      </div>
    </div>
  );
}
