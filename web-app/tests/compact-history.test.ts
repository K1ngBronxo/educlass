import { test } from "node:test";
import assert from "node:assert/strict";
import { compactHistory } from "../src/lib/compact-history.ts";
test("compact only the request, keep the latest six turns and remove photos", () => {
  const turns = Array.from({ length: 40 }, (_, i) => ({
    role: "student" as const,
    text: i + " Example ".repeat(340),
    photo: "private",
  }));
  const compact = compactHistory(turns);
  assert.deepEqual(
    compact.slice(-6).map((t) => t.text),
    turns.slice(-6).map((t) => t.text),
  );
  assert.ok(compact.length < turns.length);
  assert.ok(compact.every((t) => !("photo" in t)));
  assert.equal(turns[0].photo, "private");
});
