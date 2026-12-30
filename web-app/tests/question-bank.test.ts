import { test } from "node:test";
import assert from "node:assert/strict";
import { bankPaper, exactAnswer } from "../src/lib/server/question-bank.ts";
import { bankLimit } from "../src/lib/bank-coverage.ts";
import { SUBJECTS } from "../src/lib/subjects.ts";

test("all covered papers have distinct prompts, four unique options and valid marking keys", () => {
  for (const s of SUBJECTS) {
    const count = bankLimit(s.id);
    if (!count) {
      assert.equal(bankPaper(s.id, 5), null);
      continue;
    }
    for (const bece of [true, false]) {
      const paper = bankPaper(s.id, count, [], bece)!;
      assert.equal(new Set(paper.map((q) => q.prompt)).size, count);
      for (const q of paper) {
        assert.equal(new Set(q.options).size, 4, q.prompt);
        assert.ok(q.explanation.includes(q.options[q.answer]));
        if (s.id === "english") assert.ok(q.options.every((word) => q.prompt.includes(word)));
        if (s.id === "core_maths") {
          const [a, b, c] = q.prompt.match(/\d+/g)!.map(Number);
          const correct =
            q.topic === "Algebra"
              ? (c - b) / a
              : q.topic === "Ratio"
                ? (a * b) / (b + c)
                : q.topic === "Geometry"
                  ? (a * b) / 2
                  : (a * b) / 100;
          assert.equal(+q.options[q.answer], correct, q.prompt);
        }
      }
    }
    assert.equal(bankPaper(s.id, count + 1), null);
  }
});
test("short answers accept equivalent spellings and reject wrong quantities", () => {
  assert.ok(exactAnswer("THE cell membrane.", "Cell membrane"));
  assert.ok(exactAnswer("3.0", "3"));
  assert.ok(!exactAnswer("30", "3"));
  assert.ok(exactAnswer("O₂", "Oxygen"));
});
