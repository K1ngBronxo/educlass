import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  EXPECTED_MS,
  STAGE_STEPS,
  computeProgressPct,
  stageCaptionFor,
  taskKindForJobId,
  type AITaskKind,
} from "../src/lib/ai-progress-math.ts";

test("computeProgressPct starts at 6%, increases monotonically, and caps at 95%", () => {
  const p0 = computeProgressPct(0, 6000);
  const p1 = computeProgressPct(1500, 6000);
  const p2 = computeProgressPct(6000, 6000);
  const p3 = computeProgressPct(15000, 6000);
  const pLong = computeProgressPct(180000, 6000);

  assert.equal(p0, 6);
  assert.ok(p1 > p0, `expected ${p1} > ${p0}`);
  assert.ok(p2 > p1, `expected ${p2} > ${p1}`);
  assert.ok(p3 > p2, `expected ${p3} > ${p2}`);
  assert.equal(pLong, 95);
  assert.equal(computeProgressPct(-5000, 6000), 6);
});

test("stageCaptionFor advances cleanly through every AITaskKind stage", () => {
  const kinds = Object.keys(STAGE_STEPS) as AITaskKind[];
  for (const kind of kinds) {
    assert.ok(EXPECTED_MS[kind] >= 3000, `expected duration >= 3s for ${kind}`);
    const first = stageCaptionFor(kind, 6);
    const last = stageCaptionFor(kind, 95);
    assert.equal(first, STAGE_STEPS[kind][0]);
    assert.equal(last, STAGE_STEPS[kind][STAGE_STEPS[kind].length - 1]);
  }
});

test("taskKindForJobId maps every background job ID to the right progress kind", () => {
  assert.equal(taskKindForJobId("wassce-exam"), "exam");
  assert.equal(taskKindForJobId("custom-quiz"), "quiz");
  assert.equal(taskKindForJobId("live-quiz"), "live-quiz");
  assert.equal(taskKindForJobId("flashcards"), "flashcards");
  assert.equal(taskKindForJobId("game-set:rush"), "game");
  assert.equal(taskKindForJobId("lesson-check:t1:q"), "questions");
  assert.equal(taskKindForJobId("other"), "studio");
});

test("chat screens remain free of AIProgressBar (chats stay gradual typing only)", () => {
  const chatFiles = [
    "src/components/chat.tsx",
    "src/components/visual-reply.tsx",
    "src/app/app/(tabs)/tutor/page.tsx",
  ];
  for (const rel of chatFiles) {
    const content = readFileSync(path.resolve(process.cwd(), rel), "utf8");
    assert.equal(content.includes("AIProgressBar"), false, `${rel} must not render AIProgressBar`);
  }
});

test("keep-warm GET handlers never burn Gemini generateContent/interactions quota", () => {
  const warmup = readFileSync(path.resolve(process.cwd(), "src/app/api/warmup/route.ts"), "utf8");
  assert.equal(warmup.includes("generateContent"), false);
  assert.equal(warmup.includes("interactions.create"), false);
  assert.ok(warmup.includes("export async function GET"));
});
