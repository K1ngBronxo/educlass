import { test } from "node:test";
import assert from "node:assert/strict";
import { resources, findResources } from "../src/lib/curriculum.ts";
import { bloodMatch } from "../src/lib/blood-wasm.ts";
import { buildIndex, matchIndex } from "../src/lib/resource-index.ts";
test("Blood curriculum matches full scans and JS fallback with all filter rules", () => {
  const profile = { form: "SHS 2", subjects: ["core_maths"], programme: "", role: "student" };
  const index = buildIndex(resources.map((r) => r.terms));
  assert.ok(bloodMatch(index.ids, new Uint32Array(4), resources.length));
  for (const q of [
    "biology",
    "maths",
    "science section2",
    "SHS1 cells",
    "year 3",
    "graphs",
    "level 2",
    "café",
    " ",
    "physics light",
    "xyz",
  ]) {
    assert.deepEqual(
      findResources(profile, q, 0, "", false, resources, index).map((r) => r.id),
      findResources(profile, q, 0, "", false).map((r) => r.id),
    );
    const words = q.split(" ");
    assert.deepEqual(matchIndex(index, words), matchIndex(index, words, false));
  }
});
