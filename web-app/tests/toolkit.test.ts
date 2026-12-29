import test from "node:test";
import assert from "node:assert/strict";
import { isTool, pages, toolSurface, readSurface } from "../src/lib/toolkit.ts";

test("page selections keep requested order and reject invalid spans", () => {
  assert.deepEqual(pages("", 3), [0, 1, 2]);
  assert.deepEqual(pages("3,1-2, 2", 4), [2, 0, 1]);
  for (const s of ["0", "2-1", "3-5", "1,", "1.2", "1-9999999999"]) assert.equal(pages(s, 4), null);
});
test("study cards use known tools and bounded seeds", () => {
  assert.equal(isTool("constructor"), false);
  assert.equal(isTool("graph"), true);
  const [create, update] = toolSurface("graph", "x".repeat(5000));
  assert.equal(create.createSurface.surfaceId, update.updateComponents.surfaceId);
  assert.equal(update.updateComponents.components[0].seed.length, 4000);
});

test("A2UI messages require a matching surface and a supported root", () => {
  const pair = toolSurface("calc", "1+2");
  const text = JSON.stringify(pair);
  assert.deepEqual(readSurface(text), pair);
  for (const bad of [
    text.replace("study-calc", "other"),
    text.replace("StudyCard", "HTML"),
    text.replace("urn:educlass", "urn:thirdparty"),
    text.replace('"calc"', '"__proto__"'),
    "[null]",
    "[1,2]",
  ])
    assert.equal(readSurface(bad), null);
});
