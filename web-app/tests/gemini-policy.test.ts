import { test } from "node:test";
import assert from "node:assert/strict";
import { GEMINI_MODEL, flashEffort, newestFlash, isQuickTurn, rateLimitInfo, thinkingLevelFor } from "../src/lib/server/gemini-policy.ts";

test("Gemini model is locked to gemini-flash-latest", () => {
  assert.equal(GEMINI_MODEL, "gemini-flash-latest");
});

test("quick turns skip thinking (minimal) while complex problems use low thinking", () => {
  assert.equal(thinkingLevelFor([{ role: "student", text: "hi" }]), "minimal");
  assert.equal(thinkingLevelFor([{ role: "student", text: "thanks!" }]), "minimal");
  assert.equal(thinkingLevelFor([{ role: "student", text: "what is osmosis?" }]), "minimal");
  assert.equal(thinkingLevelFor([{ role: "student", text: "(The student has just opened this stage and is waiting for you to begin.)" }]), "minimal");

  assert.equal(thinkingLevelFor([{ role: "student", text: "Solve 2x + 5 = 15" }]), "low");
  assert.equal(thinkingLevelFor([{ role: "student", text: "Can you prove Pythagoras theorem step by step?" }]), "low");
  assert.equal(thinkingLevelFor([{ role: "student", text: "Check this", photos: [{ data: "x", mimeType: "image/jpeg" }] }]), "low");
  assert.equal(isQuickTurn([{ role: "student", text: "a".repeat(160) }]), false);
});

test("only explicit per-day limits are labelled daily", () => {
  const daily = rateLimitInfo({ status: 429, message: "RESOURCE_EXHAUSTED: GenerateRequestsPerDayPerProjectPerModel" });
  assert.ok(daily);
  assert.equal(daily.status, 429);
  assert.equal(daily.daily, true);
  assert.match(daily.message, /daily quota/i);

  const perMin = rateLimitInfo({ status: 429, message: "Too Many Requests" });
  assert.ok(perMin);
  assert.equal(perMin.status, 429);
  assert.equal(perMin.daily, false);
  assert.match(perMin.message, /wait a minute/i);
  assert.doesNotMatch(perMin.message, /tomorrow/i);
  for(const message of ["You exceeded your current quota", "RequestsPerDay, limit: 0"]){
    assert.equal(rateLimitInfo({status:429,message})?.daily,false);
  }

  assert.equal(rateLimitInfo({ status: 500, message: "Internal error" }), null);
});

test("missing alias resolves to the newest full Flash model with generation support", () => {
  const models = ["gemini-2.5-flash", "gemini-3.9-flash", "gemini-3.10-flash", "gemini-4-flash-lite",
    "gemini-5-pro", "gemini-5-flash-image", "gemini-6-flash-preview"].map(name => ({
    name: "models/" + name, supportedGenerationMethods: ["generateContent"],
  }));
  assert.equal(newestFlash([...models, { name: "gemini-7-flash", supportedActions: ["embedContent"] }]), "gemini-3.10-flash");
  assert.equal(newestFlash(models.slice(3)), undefined);
  assert.equal(newestFlash([{name: "models/gemini-3-flash", supportedActions: ["generateContent"]}]), "gemini-3-flash");
});

test("rolling and current Flash requests use supported thinking levels", () => {
  const quick = thinkingLevelFor([{role:"student",text:"Hello"}]);
  assert.equal(flashEffort(GEMINI_MODEL, quick), "low");
  assert.equal(flashEffort("gemini-3.8-flash", quick), "low");
  assert.equal(flashEffort("gemini-3.6-flash", quick), "minimal");
  assert.equal(flashEffort("gemini-2.5-flash", quick), undefined);
  assert.equal(flashEffort(GEMINI_MODEL,"high"), "high");
});
