import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildDefaultSlots,
  CUTOFF_DISCLAIMER,
  estimateSubjectGrades,
  GHANA_PROGRAMMES,
  gradeFromPct,
  matchProgramme,
  overallAggregate,
  type GradeSlot,
} from "../src/lib/cutoffs.ts";
import { computeReadiness } from "../src/lib/readiness.ts";
import { FORMULA_SHEETS, formulaSheetBySubject, searchFormulas } from "../src/lib/formulas-gh.ts";

test("cutoffs.ts covers Ghana flagship universities & TVET with valid ranges and disclaimer", () => {
  assert.ok(GHANA_PROGRAMMES.length >= 24, `expected >= 24 programmes, got ${GHANA_PROGRAMMES.length}`);
  assert.ok(CUTOFF_DISCLAIMER.toLowerCase().includes("cutoff"));

  const institutions = new Set(GHANA_PROGRAMMES.map((p) => p.shortInst));
  for (const inst of ["UG Legon", "KNUST", "UCC", "UMaT", "UHAS", "UPSA", "UEW", "Ashesi", "ATU", "KsTU"]) {
    assert.ok(institutions.has(inst), `missing institution ${inst}`);
  }

  for (const p of GHANA_PROGRAMMES) {
    assert.ok(p.cutoffMin >= 6 && p.cutoffMin <= p.cutoffMax && p.cutoffMax <= 36, `invalid cutoff on ${p.id}`);
    assert.ok(p.electives.length > 0 && p.requirementNote.length > 5, `incomplete metadata on ${p.id}`);
  }
});

test("gradeFromPct uses official WAEC Ghana thresholds and clamps invalid inputs", () => {
  assert.deepEqual(gradeFromPct(75), { label: "A1", num: 1 });
  assert.deepEqual(gradeFromPct(74), { label: "B2", num: 2 });
  assert.deepEqual(gradeFromPct(65), { label: "B3", num: 3 });
  assert.deepEqual(gradeFromPct(50), { label: "C6", num: 6 });
  assert.deepEqual(gradeFromPct(39), { label: "F9", num: 9 });
  assert.deepEqual(gradeFromPct(-10), { label: "F9", num: 9 });
  assert.deepEqual(gradeFromPct(Number.NaN), { label: "F9", num: 9 });
});

test("estimateSubjectGrades combines papers, topic mastery, and attempts per subject", () => {
  const topics = [
    { id: "t1", subjectId: "core_maths", mastery: 0.8 },
    { id: "t2", subjectId: "physics", mastery: 0.5 },
  ];
  const attempts = [
    { topicId: "t1", answer: 0, chosen: 0 },
    { topicId: "t1", answer: 1, chosen: 1 },
    { topicId: "t2", answer: 0, chosen: 1 },
    { topicId: "t2", answer: 0, chosen: 0 },
  ];
  const papers = [
    {
      subject: "core_maths",
      finished: 1000,
      questions: [
        { prompt: "q1", options: ["a", "b"], answer: 0, explanation: "" },
        { prompt: "q2", options: ["a", "b"], answer: 1, explanation: "" },
      ],
      answers: [0, 1],
    },
  ];
  const est = estimateSubjectGrades(topics, attempts, papers);
  assert.equal(est.core_maths.grade, "A1");
  assert.equal(est.core_maths.gradeNum, 1);
  assert.equal(est.physics.pct, 50);
  assert.equal(est.physics.grade, "C6");
});

test("matchProgramme classifies on_track, close, stretch, and pinpoints weakest counted subject", () => {
  const knustComp = GHANA_PROGRAMMES.find((p) => p.id === "knust-comp-eng")!;
  const slotsStrong: GradeSlot[] = [
    { slot: "core_english", subjectId: "english", grade: 1 },
    { slot: "core_maths", subjectId: "core_maths", grade: 1 },
    { slot: "core_science", subjectId: "int_science", grade: 2 },
    { slot: "core_social", subjectId: "social", grade: 3 },
    { slot: "elective_1", subjectId: "emaths", grade: 1 },
    { slot: "elective_2", subjectId: "physics", grade: 2 },
    { slot: "elective_3", subjectId: "chemistry", grade: 2 },
    { slot: "elective_4", subjectId: "computing", grade: 5 },
  ];
  const onTrack = matchProgramme(knustComp, slotsStrong, ["emaths", "physics", "chemistry"]);
  assert.equal(onTrack.status, "on_track");
  assert.equal(onTrack.aggregate, 9);
  assert.equal(onTrack.gap, 0);
  assert.equal(overallAggregate(slotsStrong), 9);

  // Push Physics to C4 (4) -> aggregate = 1 + 1 + 2 + 1 + 4 + 2 = 11 (2 pts away from cutoffMax 9 => close!)
  const slotsClose = slotsStrong.map((s) => (s.subjectId === "physics" ? { ...s, grade: 4 } : s));
  const close = matchProgramme(knustComp, slotsClose, ["emaths", "physics", "chemistry"]);
  assert.equal(close.status, "close");
  assert.equal(close.aggregate, 11);
  assert.equal(close.gap, 2);
  assert.equal(close.weakestCounted?.subjectId, "physics");
  assert.equal(close.weakestCounted?.label, "C4");

  // Push several subjects to C6 -> aggregate = 24 => stretch
  const slotsStretch = slotsStrong.map((s) => ({ ...s, grade: 4 }));
  const stretch = matchProgramme(knustComp, slotsStretch, []);
  assert.equal(stretch.status, "stretch");
  assert.equal(stretch.aggregate, 24);

  // Incomplete slots
  const empty = buildDefaultSlots(["emaths", "physics"]);
  assert.equal(matchProgramme(knustComp, empty, []).status, "incomplete");
});

test("readiness.ts computes deterministic readiness, projected grade, triage counts, and weakest targets", () => {
  const now = 1_700_000_000_000;
  const DAY = 86_400_000;
  const baseProfile = {
    subjects: ["core_maths", "physics", "english"],
    programme: "General Science",
    feelings: { physics: "hard" as const, core_maths: "good" as const },
    goal: "A1",
  };

  // Empty state
  const empty = computeReadiness(baseProfile, [], [], [], [], now);
  assert.equal(empty.hasEvidence, false);
  assert.equal(empty.readinessPct, 0);
  assert.equal(empty.dueMistakes, 0);
  assert.equal(empty.dueCards, 0);
  assert.equal(empty.weakestSubject?.id, "physics");

  // Active state with topics, attempts (due + fixed + future), cards, and finished paper
  const topics = [
    { id: "tm1", title: "Quadratic Equations", subjectId: "core_maths", mastery: 0.9, asked: false },
    { id: "tp1", title: "Projectile Motion", subjectId: "physics", mastery: 0.45, asked: true },
  ];
  const attempts = [
    { topicId: "tp1", answer: 1, chosen: 0, at: now - 2 * DAY, fixed: false }, // due mistake
    { topicId: "tp1", answer: 1, chosen: 0, at: now - 2 * DAY, fixed: true }, // fixed -> not due
    { topicId: "tm1", answer: 0, chosen: 0, at: now - 2 * DAY, fixed: false }, // correct -> not a mistake
    { topicId: "tp1", answer: 1, chosen: 2, at: now, reviewAt: now + 3 * DAY, fixed: false }, // future -> not due
  ];
  const cards = [
    { due: now - 1000 }, // due
    { due: now }, // due
    { due: now + DAY }, // not due
  ];
  const papers = [
    {
      subject: "core_maths",
      finished: now - DAY,
      questions: [
        { prompt: "1", options: ["a", "b"], answer: 0, explanation: "" },
        { prompt: "2", options: ["a", "b"], answer: 1, explanation: "" },
        { prompt: "3", options: ["a", "b"], answer: 0, explanation: "" },
        { prompt: "4", options: ["a", "b"], answer: 1, explanation: "" },
      ],
      answers: [0, 1, 0, 0], // 75%
    },
  ];

  const r = computeReadiness(baseProfile, topics, attempts, cards, papers, now);
  assert.equal(r.hasEvidence, true);
  assert.ok(r.readinessPct > 0 && r.readinessPct <= 100);
  assert.equal(r.dueMistakes, 1);
  assert.equal(r.dueCards, 2);
  assert.equal(r.masteredTopics, 1);
  assert.equal(r.totalTopics, 2);
  assert.equal(r.weakestSubject?.id, "physics");
  assert.equal(r.weakestTopic?.id, "tp1");
  assert.ok(["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"].includes(r.projectedGrade));

  // Unattempted QuickGameSet seed records (chosen: -1, fixed: true) must NOT count as failures or evidence
  const gameSeeds = [
    { topicId: "tm1", answer: 0, chosen: -1, at: now, fixed: true },
    { topicId: "tm1", answer: 1, chosen: -1, at: now, fixed: true },
  ];
  const emptyWithSeeds = computeReadiness(baseProfile, [{ id: "tm1", title: "Algebra", subjectId: "core_maths", mastery: null, asked: false }], gameSeeds, [], [], now);
  assert.equal(emptyWithSeeds.hasEvidence, false);
  assert.equal(emptyWithSeeds.readinessPct, 0);
  assert.equal(emptyWithSeeds.dueMistakes, 0);

  const estWithSeeds = estimateSubjectGrades(
    [{ id: "tm1", subjectId: "core_maths", mastery: null }],
    gameSeeds,
    [],
  );
  assert.equal(estWithSeeds.core_maths, undefined);
});

test("formulas-gh.ts provides curated non-empty WAEC sheets across all 8 subjects with balanced KaTeX", () => {
  const requiredSubjects = [
    "core_maths",
    "emaths",
    "physics",
    "chemistry",
    "biology",
    "int_science",
    "economics",
    "fin_accounting",
  ];
  const ids = new Set<string>();
  for (const subjectId of requiredSubjects) {
    const sheet = formulaSheetBySubject(subjectId);
    assert.ok(sheet, `missing formula sheet for ${subjectId}`);
    assert.ok(sheet.items.length >= 6, `expected >= 6 formulas in ${subjectId}`);
    for (const item of sheet.items) {
      assert.ok(!ids.has(item.id), `duplicate formula id ${item.id}`);
      ids.add(item.id);
      assert.ok(item.title.trim().length > 0);
      assert.ok(item.formula.includes("$$"), `formula ${item.id} should use display KaTeX`);
      assert.ok(item.whenToUse.trim().length > 10);
      assert.ok(item.examTrap.trim().length > 10);
      // Verify balanced $$ pairs
      const displayCount = (item.formula.match(/\$\$/g) ?? []).length;
      assert.equal(displayCount % 2, 0, `unbalanced $$ in ${item.id}`);
    }
  }
  assert.equal(FORMULA_SHEETS.length, 8);
  assert.ok(searchFormulas("all", "quadratic").some((f) => f.id === "cm-quadratic"));
  assert.ok(searchFormulas("physics", "ohm").some((f) => f.id === "ph-electricity"));
  assert.equal(searchFormulas("biology", "depreciation").length, 0);
});

import katex from "katex";

test("every LaTeX expression in formulas-gh.ts renders cleanly in KaTeX without syntax errors", () => {
  for (const sheet of FORMULA_SHEETS) {
    for (const item of sheet.items) {
      for (const field of [item.formula, item.whenToUse, item.examTrap]) {
        const displayMatches = [...field.matchAll(/\$\$([\s\S]+?)\$\$/g)];
        for (const m of displayMatches) {
          assert.doesNotThrow(
            () => katex.renderToString(m[1].trim(), { displayMode: true, throwOnError: true, strict: false }),
            `KaTeX display error in ${item.id}: ${m[1]}`,
          );
        }
        const withoutDisplay = field.replace(/\$\$[\s\S]+?\$\$/g, "");
        const inlineMatches = [...withoutDisplay.matchAll(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g)];
        for (const m of inlineMatches) {
          assert.doesNotThrow(
            () => katex.renderToString(m[1].trim(), { displayMode: false, throwOnError: true, strict: false }),
            `KaTeX inline error in ${item.id}: ${m[1]}`,
          );
        }
      }
    }
  }
});
