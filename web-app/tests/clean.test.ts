import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCards, cleanQuestions, cleanTopics } from "../src/lib/clean.ts";

const q = { prompt: "2 + 2?", options: ["3", "4", "5", "6"], answer: 1, explanation: "Count on." };

test("only well formed questions reach the student", () => {
  const bad = [
    { ...q, answer: 4 }, { ...q, answer: "1" }, { ...q, options: ["3", "4"] },
    { ...q, options: ["4", "4", "5", "6"] }, { ...q, prompt: " " }, null, "x",
  ];
  assert.deepEqual(cleanQuestions({ questions: [q, ...bad] }), [q]);
  assert.deepEqual(cleanQuestions(null), []);
  assert.deepEqual(cleanQuestions({ questions: "no" }), []);
});

test("topics are deduplicated and limited to the student's subjects", () => {
  const t = (title: string, subjectId: string) => ({ title, subjectId, summary: "", pages: [1, -1, "2", 2.5], asked: true });
  const out = cleanTopics({ topics: [t("Moles", "chemistry"), t("moles", "chemistry"), t("Osmosis", "biology")] }, ["chemistry"]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].pages, [1, 2]);
});

test("empty cards are dropped", () => {
  assert.equal(cleanCards({ cards: [{ front: "a", back: "" }, { front: "a", back: "b" }] }).length, 1);
});
