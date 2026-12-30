import type { Paper } from "./studio.ts";
import { score } from "./studio.ts";
import { CORE, subjectById } from "./subjects.ts";
import type { Attempt, Topic } from "./types.ts";

export const CUTOFF_DISCLAIMER =
  "Typical historical WASSCE cutoff range — always confirm current admission rules and cutoffs directly with the institution.";

export const WAEC_GRADES = ["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"] as const;
export type WaecGrade = (typeof WAEC_GRADES)[number];

const WAEC_MIN_PCT = [75, 70, 65, 60, 55, 50, 45, 40, 0] as const;

/** Official WAEC Ghana WASSCE grade mapping (75%+ = A1, clamped safely to F9). */
export function gradeFromPct(pct: number): { label: WaecGrade; num: number } {
  const safe = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
  const idx = WAEC_MIN_PCT.findIndex((min) => safe >= min);
  const safeIdx = idx === -1 ? WAEC_GRADES.length - 1 : idx;
  return { label: WAEC_GRADES[safeIdx], num: safeIdx + 1 };
}

export function gradeLabel(num: number): WaecGrade | "—" {
  return Number.isInteger(num) && num >= 1 && num <= 9 ? WAEC_GRADES[num - 1] : "—";
}

export type TrackKind =
  | "STEM"
  | "Health"
  | "Tech"
  | "Business"
  | "Arts & Law"
  | "Education"
  | "TVET & Applied";

export const TRACKS: TrackKind[] = [
  "STEM",
  "Health",
  "Tech",
  "Business",
  "Arts & Law",
  "Education",
  "TVET & Applied",
];

export interface UniProgramme {
  id: string;
  name: string;
  institution: string;
  shortInst: string;
  url: string;
  track: TrackKind;
  /** Typical historical WASSCE aggregate range (best 6: 3 core + 3 electives). Lower is stronger. */
  cutoffMin: number;
  cutoffMax: number;
  /** Which third core counts besides English and Core Maths */
  thirdCore: "int_science" | "social" | "either";
  /** Typical SHS/TVET elective subject IDs feeding this programme */
  electives: string[];
  /** Concise note on typical subject prerequisites */
  requirementNote: string;
}

export const GHANA_PROGRAMMES: UniProgramme[] = [
  {
    id: "ug-medicine",
    name: "MBChB Medicine & Surgery",
    institution: "University of Ghana (Legon)",
    shortInst: "UG Legon",
    url: "https://admissions.ug.edu.gh/",
    track: "Health",
    cutoffMin: 6,
    cutoffMax: 7,
    thirdCore: "int_science",
    electives: ["biology", "chemistry", "physics", "emaths"],
    requirementNote: "General Science: Chemistry, Biology, plus Physics or Additional Maths.",
  },
  {
    id: "ug-law",
    name: "LLB Law (Post-WASSCE)",
    institution: "University of Ghana (Legon)",
    shortInst: "UG Legon",
    url: "https://admissions.ug.edu.gh/",
    track: "Arts & Law",
    cutoffMin: 6,
    cutoffMax: 9,
    thirdCore: "either",
    electives: ["literature", "government", "economics", "history", "crs"],
    requirementNote: "Strong passes across English, Core Maths, and 3 Arts/Business/Science electives + entrance exam.",
  },
  {
    id: "ug-cs",
    name: "BSc Computer Science",
    institution: "University of Ghana (Legon)",
    shortInst: "UG Legon",
    url: "https://admissions.ug.edu.gh/",
    track: "Tech",
    cutoffMin: 7,
    cutoffMax: 11,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "computing", "ict"],
    requirementNote: "Additional Maths plus Physics/Chemistry or Computing.",
  },
  {
    id: "ug-admin",
    name: "BSc Administration",
    institution: "University of Ghana (Legon)",
    shortInst: "UG Legon",
    url: "https://admissions.ug.edu.gh/",
    track: "Business",
    cutoffMin: 7,
    cutoffMax: 11,
    thirdCore: "social",
    electives: ["fin_accounting", "business", "economics", "emaths"],
    requirementNote: "Business or General Arts/Science with strong Core Maths & English.",
  },
  {
    id: "ug-econ",
    name: "BA Economics",
    institution: "University of Ghana (Legon)",
    shortInst: "UG Legon",
    url: "https://admissions.ug.edu.gh/",
    track: "Business",
    cutoffMin: 9,
    cutoffMax: 14,
    thirdCore: "social",
    electives: ["economics", "emaths", "geography", "government", "business"],
    requirementNote: "Economics recommended with strong Core or Additional Maths.",
  },
  {
    id: "knust-comp-eng",
    name: "BSc Computer Engineering",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "Tech",
    cutoffMin: 6,
    cutoffMax: 9,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "computing", "robotics"],
    requirementNote: "Core & Additional Maths, Physics, plus Chemistry or Applied Electricity/Computing.",
  },
  {
    id: "knust-civil-eng",
    name: "BSc Civil Engineering",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "STEM",
    cutoffMin: 7,
    cutoffMax: 11,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "engineering", "design_comm"],
    requirementNote: "Additional Maths, Physics, and Chemistry (or Technical Drawing/Engineering).",
  },
  {
    id: "knust-mech-eng",
    name: "BSc Mechanical Engineering",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "STEM",
    cutoffMin: 7,
    cutoffMax: 11,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "auto_metal", "engineering"],
    requirementNote: "Additional Maths, Physics, plus Chemistry or Metal/Automotive Tech.",
  },
  {
    id: "knust-pharmd",
    name: "Doctor of Pharmacy (PharmD)",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "Health",
    cutoffMin: 6,
    cutoffMax: 8,
    thirdCore: "int_science",
    electives: ["chemistry", "biology", "physics", "emaths"],
    requirementNote: "Chemistry and Biology required, plus Physics or Additional Maths.",
  },
  {
    id: "knust-arch",
    name: "BSc Architecture",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "STEM",
    cutoffMin: 7,
    cutoffMax: 12,
    thirdCore: "either",
    electives: ["emaths", "physics", "design_comm", "art_studio", "geography"],
    requirementNote: "Science, Technical, or Visual Arts with Additional Maths/Technical Drawing.",
  },
  {
    id: "knust-actuarial",
    name: "BSc Actuarial Science",
    institution: "KNUST (Kumasi)",
    shortInst: "KNUST",
    url: "https://apps.knust.edu.gh/admissions/",
    track: "Business",
    cutoffMin: 8,
    cutoffMax: 13,
    thirdCore: "int_science",
    electives: ["emaths", "economics", "fin_accounting", "physics", "business"],
    requirementNote: "Strong Additional Maths plus two Science, Business, or Economics electives.",
  },
  {
    id: "ucc-cs",
    name: "BSc Computer Science",
    institution: "University of Cape Coast (UCC)",
    shortInst: "UCC",
    url: "https://admissions.ucc.edu.gh/",
    track: "Tech",
    cutoffMin: 10,
    cutoffMax: 16,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "computing", "ict"],
    requirementNote: "Additional Maths plus two Science or Computing/ICT electives.",
  },
  {
    id: "ucc-nursing",
    name: "BSc Nursing",
    institution: "University of Cape Coast (UCC)",
    shortInst: "UCC",
    url: "https://admissions.ucc.edu.gh/",
    track: "Health",
    cutoffMin: 9,
    cutoffMax: 14,
    thirdCore: "int_science",
    electives: ["biology", "chemistry", "physics", "food", "living"],
    requirementNote: "General Science (Biology & Chemistry) or Home Economics with Biology.",
  },
  {
    id: "ucc-bcom",
    name: "BCom Accounting & Finance",
    institution: "University of Cape Coast (UCC)",
    shortInst: "UCC",
    url: "https://admissions.ucc.edu.gh/",
    track: "Business",
    cutoffMin: 10,
    cutoffMax: 16,
    thirdCore: "social",
    electives: ["fin_accounting", "business", "economics", "cost_accounting"],
    requirementNote: "Accounting, Business Management, and Economics/Elective Maths.",
  },
  {
    id: "umat-mining",
    name: "BSc Mining Engineering",
    institution: "UMaT (Tarkwa)",
    shortInst: "UMaT",
    url: "https://umat.edu.gh/",
    track: "STEM",
    cutoffMin: 10,
    cutoffMax: 17,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "geography"],
    requirementNote: "Additional Maths, Physics, and Chemistry required.",
  },
  {
    id: "umat-renewable",
    name: "BSc Renewable Energy Engineering",
    institution: "UMaT (Tarkwa)",
    shortInst: "UMaT",
    url: "https://umat.edu.gh/",
    track: "STEM",
    cutoffMin: 11,
    cutoffMax: 18,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "electrical_electronic", "t_solar"],
    requirementNote: "Additional Maths and Physics plus Chemistry or Electrical/Solar Tech.",
  },
  {
    id: "uhas-nursing",
    name: "BSc Nursing & Midwifery",
    institution: "UHAS (Ho)",
    shortInst: "UHAS",
    url: "https://uhas.edu.gh/",
    track: "Health",
    cutoffMin: 9,
    cutoffMax: 14,
    thirdCore: "int_science",
    electives: ["biology", "chemistry", "physics", "food"],
    requirementNote: "General Science preferred; strong General Science core + Biology/Chemistry.",
  },
  {
    id: "uhas-biomed",
    name: "BSc Biomedical Science",
    institution: "UHAS (Ho)",
    shortInst: "UHAS",
    url: "https://uhas.edu.gh/",
    track: "Health",
    cutoffMin: 8,
    cutoffMax: 13,
    thirdCore: "int_science",
    electives: ["biology", "chemistry", "physics", "biomedical", "emaths"],
    requirementNote: "Chemistry, Biology, plus Physics or Additional Maths.",
  },
  {
    id: "upsa-accounting",
    name: "BSc Accounting",
    institution: "UPSA (Accra)",
    shortInst: "UPSA",
    url: "https://upsa.edu.gh/",
    track: "Business",
    cutoffMin: 12,
    cutoffMax: 19,
    thirdCore: "social",
    electives: ["fin_accounting", "business", "economics", "cost_accounting"],
    requirementNote: "Three Business electives (Accounting strongly recommended) + C6 in cores.",
  },
  {
    id: "upsa-finance",
    name: "BSc Banking & Finance",
    institution: "UPSA (Accra)",
    shortInst: "UPSA",
    url: "https://upsa.edu.gh/",
    track: "Business",
    cutoffMin: 13,
    cutoffMax: 21,
    thirdCore: "social",
    electives: ["fin_accounting", "business", "economics", "emaths"],
    requirementNote: "Business, General Arts (Economics), or Science with C6 or better in cores.",
  },
  {
    id: "uew-maths-ed",
    name: "BEd Mathematics Education",
    institution: "University of Education, Winneba (UEW)",
    shortInst: "UEW",
    url: "https://uew.edu.gh/",
    track: "Education",
    cutoffMin: 14,
    cutoffMax: 22,
    thirdCore: "int_science",
    electives: ["emaths", "physics", "chemistry", "economics"],
    requirementNote: "Credit in Core & Additional Maths plus two related electives.",
  },
  {
    id: "uew-english-ed",
    name: "BEd English Language Education",
    institution: "University of Education, Winneba (UEW)",
    shortInst: "UEW",
    url: "https://uew.edu.gh/",
    track: "Education",
    cutoffMin: 14,
    cutoffMax: 22,
    thirdCore: "social",
    electives: ["literature", "history", "government", "french", "ghanaian_language"],
    requirementNote: "Strong English Language & Literature in English plus two Arts electives.",
  },
  {
    id: "ashesi-cs",
    name: "BSc Computer Science / MIS",
    institution: "Ashesi University (Berekuso)",
    shortInst: "Ashesi",
    url: "https://www.ashesi.edu.gh/",
    track: "Tech",
    cutoffMin: 6,
    cutoffMax: 12,
    thirdCore: "either",
    electives: ["emaths", "computing", "physics", "economics", "business"],
    requirementNote: "Holistic review (essays + leadership) alongside strong Maths & WASSCE grades.",
  },
  {
    id: "atu-btech-eng",
    name: "BTech Electrical / Mechanical Engineering",
    institution: "Accra Technical University (ATU)",
    shortInst: "ATU",
    url: "https://atu.edu.gh/",
    track: "TVET & Applied",
    cutoffMin: 15,
    cutoffMax: 24,
    thirdCore: "int_science",
    electives: [
      "electrical_electronic",
      "auto_metal",
      "physics",
      "emaths",
      "t_electrical",
      "t_mechanical",
      "t_vehicle",
    ],
    requirementNote: "SHS Science/Technical or TVET Certificate II in Electrical/Mechanical trades.",
  },
  {
    id: "kstu-btech-build",
    name: "BTech Building, Civil & Hospitality Tech",
    institution: "Kumasi Technical University (KsTU)",
    shortInst: "KsTU",
    url: "https://kstu.edu.gh/",
    track: "TVET & Applied",
    cutoffMin: 16,
    cutoffMax: 24,
    thirdCore: "either",
    electives: [
      "building_wood",
      "design_comm",
      "t_building",
      "t_wood",
      "clothing",
      "food",
      "t_catering",
    ],
    requirementNote: "SHS Technical, Home Economics, or TVET Certificate II in Building/Hospitality.",
  },
];

export interface SubjectGradeEstimate {
  subjectId: string;
  pct: number;
  gradeNum: number;
  grade: WaecGrade;
  samples: number;
}

/**
 * Estimates per-subject WASSCE percentage and grade (A1–F9) from EduClass vault data.
 * Combines finished exam papers (highest weight), topic mastery, and question attempt accuracy.
 */
export function estimateSubjectGrades(
  topics: Array<Pick<Topic, "subjectId" | "mastery"> & { id: string }>,
  attempts: Array<Pick<Attempt, "topicId" | "answer" | "chosen"> & { fixed?: boolean }>,
  papers: Array<Pick<Paper, "subject" | "questions" | "answers" | "finished">>,
): Record<string, SubjectGradeEstimate> {
  const buckets = new Map<string, { weightedSum: number; totalWeight: number; samples: number }>();
  const add = (subjectId: string, pct: number, weight: number, sampleCount: number) => {
    if (!subjectId || !Number.isFinite(pct) || weight <= 0) return;
    const prev = buckets.get(subjectId) ?? { weightedSum: 0, totalWeight: 0, samples: 0 };
    prev.weightedSum += Math.max(0, Math.min(100, pct)) * weight;
    prev.totalWeight += weight;
    prev.samples += sampleCount;
    buckets.set(subjectId, prev);
  };

  const topicSubject = new Map<string, string>();
  for (const t of topics) {
    topicSubject.set(t.id, t.subjectId);
    if (t.mastery !== null && Number.isFinite(t.mastery)) {
      add(t.subjectId, t.mastery * 100, 1.5, 1);
    }
  }

  for (const p of papers) {
    if (p.finished && p.questions.length > 0) {
      add(p.subject, score(p as Paper), 2.5, 1);
    }
  }

  const attemptCounts = new Map<string, { right: number; total: number }>();
  for (const a of attempts) {
    if (a.chosen < 0 && a.fixed) continue;
    const subjectId = topicSubject.get(a.topicId);
    if (!subjectId) continue;
    const cur = attemptCounts.get(subjectId) ?? { right: 0, total: 0 };
    cur.total += 1;
    if (a.chosen === a.answer) cur.right += 1;
    attemptCounts.set(subjectId, cur);
  }
  for (const [subjectId, { right, total }] of attemptCounts) {
    if (total > 0) {
      add(subjectId, (100 * right) / total, Math.min(2, total / 5), total);
    }
  }

  const result: Record<string, SubjectGradeEstimate> = {};
  for (const [subjectId, b] of buckets) {
    if (b.totalWeight <= 0) continue;
    const pct = Math.round(b.weightedSum / b.totalWeight);
    const { label, num } = gradeFromPct(pct);
    result[subjectId] = { subjectId, pct, gradeNum: num, grade: label, samples: b.samples };
  }
  return result;
}

export interface GradeSlot {
  /** "core_english" | "core_maths" | "core_science" | "core_social" | "elective_1".."elective_4" */
  slot: string;
  subjectId: string;
  /** 1 (A1) through 9 (F9), or 0 when unset */
  grade: number;
}

const DEFAULT_ELECTIVES = ["emaths", "physics", "chemistry", "economics", "biology", "fin_accounting", "literature"];

/** Initializes the 4 core + 4 elective grade slots from a student's chosen subjects. */
export function buildDefaultSlots(studentSubjects: string[]): GradeSlot[] {
  const coreSet = new Set(CORE);
  const chosenElectives = studentSubjects.filter((s) => !coreSet.has(s));
  const electives: string[] = [];
  for (const id of [...chosenElectives, ...DEFAULT_ELECTIVES]) {
    if (electives.length >= 4) break;
    if (!electives.includes(id)) electives.push(id);
  }
  return [
    { slot: "core_english", subjectId: "english", grade: 0 },
    { slot: "core_maths", subjectId: "core_maths", grade: 0 },
    { slot: "core_science", subjectId: "int_science", grade: 0 },
    { slot: "core_social", subjectId: "social", grade: 0 },
    ...electives.map((subjectId, i) => ({ slot: `elective_${i + 1}`, subjectId, grade: 0 })),
  ];
}

export type MatchStatus = "on_track" | "close" | "stretch" | "incomplete";

export interface ProgrammeMatch {
  programme: UniProgramme;
  status: MatchStatus;
  aggregate: number | null;
  /** Points above cutoffMax (0 when within cutoffMax, null when incomplete) */
  gap: number | null;
  /** True when at least one counted subject is D7, E8, or F9 (grade > 6) */
  hasWeakCredit: boolean;
  /** Number of student's subjects matching this programme's elective list */
  subjectFit: number;
  /** The worst (highest grade number) counted subject — prime target for a quick quiz boost */
  weakestCounted: { subjectId: string; name: string; grade: number; label: WaecGrade } | null;
}

const validGrade = (g: number) => Number.isInteger(g) && g >= 1 && g <= 9;

/**
 * Evaluates a student's WASSCE grade slots against a Ghana university/TVET programme.
 * Uses English + Core Maths + required 3rd core + best 3 electives.
 */
export function matchProgramme(
  programme: UniProgramme,
  slots: GradeSlot[],
  studentSubjects: string[] = [],
): ProgrammeMatch {
  const bySlot = new Map(slots.map((s) => [s.slot, s]));
  const english = bySlot.get("core_english");
  const maths = bySlot.get("core_maths");
  const science = bySlot.get("core_science");
  const social = bySlot.get("core_social");

  let third: GradeSlot | undefined;
  if (programme.thirdCore === "int_science") {
    third = science;
  } else if (programme.thirdCore === "social") {
    third = social;
  } else {
    const validSci = science && validGrade(science.grade) ? science : undefined;
    const validSoc = social && validGrade(social.grade) ? social : undefined;
    if (validSci && validSoc) third = validSci.grade <= validSoc.grade ? validSci : validSoc;
    else third = validSci ?? validSoc;
  }

  const electiveSlots = slots
    .filter((s) => s.slot.startsWith("elective_") && validGrade(s.grade))
    .sort((a, b) => a.grade - b.grade)
    .slice(0, 3);

  const subjectFit = programme.electives.filter((e) => studentSubjects.includes(e)).length;

  const cores = [english, maths, third].filter((s): s is GradeSlot => Boolean(s && validGrade(s.grade)));
  if (cores.length < 3 || electiveSlots.length < 3) {
    return {
      programme,
      status: "incomplete",
      aggregate: null,
      gap: null,
      hasWeakCredit: false,
      subjectFit,
      weakestCounted: null,
    };
  }

  const counted = [...cores, ...electiveSlots];
  const agg = counted.reduce((sum, s) => sum + s.grade, 0);
  const gap = Math.max(0, agg - programme.cutoffMax);
  const hasWeakCredit = counted.some((s) => s.grade > 6);

  let status: MatchStatus;
  if (agg <= programme.cutoffMax && !hasWeakCredit) {
    status = "on_track";
  } else if (agg <= programme.cutoffMax + 4) {
    status = "close";
  } else {
    status = "stretch";
  }

  // Pinpoint weakest counted subject (highest grade number; tie-break towards programme electives then maths/english).
  const worst = [...counted].sort((a, b) => {
    if (b.grade !== a.grade) return b.grade - a.grade;
    const aRel = programme.electives.includes(a.subjectId) ? 1 : 0;
    const bRel = programme.electives.includes(b.subjectId) ? 1 : 0;
    if (bRel !== aRel) return bRel - aRel;
    const aCore = a.subjectId === "core_maths" || a.subjectId === "english" ? 1 : 0;
    const bCore = b.subjectId === "core_maths" || b.subjectId === "english" ? 1 : 0;
    return bCore - aCore;
  })[0];

  return {
    programme,
    status,
    aggregate: agg,
    gap,
    hasWeakCredit,
    subjectFit,
    weakestCounted: worst
      ? {
          subjectId: worst.subjectId,
          name: subjectById(worst.subjectId).name,
          grade: worst.grade,
          label: WAEC_GRADES[worst.grade - 1],
        }
      : null,
  };
}

/** Computes overall best-6 aggregate (English + Core Maths + best of Science/Social + best 3 electives). */
export function overallAggregate(slots: GradeSlot[]): number | null {
  const english = slots.find((s) => s.slot === "core_english");
  const maths = slots.find((s) => s.slot === "core_maths");
  const thirds = slots.filter(
    (s) => (s.slot === "core_science" || s.slot === "core_social") && validGrade(s.grade),
  );
  const electives = slots
    .filter((s) => s.slot.startsWith("elective_") && validGrade(s.grade))
    .sort((a, b) => a.grade - b.grade)
    .slice(0, 3);
  if (!english || !validGrade(english.grade) || !maths || !validGrade(maths.grade) || !thirds.length || electives.length < 3) {
    return null;
  }
  const bestThird = Math.min(...thirds.map((s) => s.grade));
  return english.grade + maths.grade + bestThird + electives.reduce((sum, s) => sum + s.grade, 0);
}
