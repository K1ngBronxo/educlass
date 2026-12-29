import assert from "node:assert/strict";
import { test } from "node:test";
import { afterCard, afterCheck, buildPath, DAY, dayKey, daysToExam, excerpt, splitToday, streak, type TopicEntry } from "../src/lib/path.ts";
import type { Profile } from "../src/lib/types.ts";

const now = new Date(2027, 0, 15, 20, 0).getTime();
const profile: Profile = {
  name: "Ama", school: "", form: "SHS 3", programme: "General Science",
  subjects: ["physics", "biology"], feelings: { physics: "hard", biology: "good" },
  examDate: "2027-04-15", minutesPerDay: 30, struggles: "", notes: [], onboarded: true,
};
const topic = (id: string, over: Partial<TopicEntry> = {}): TopicEntry => ({
  id, title: id, summary: "", subjectId: "physics", materialId: null, pages: [], order: 0, asked: false,
  stage: null, mastery: null, lastScore: null, level: 0, nextReview: null, lastStudied: null, createdAt: 1, ...over,
});
const name = (id: string) => id;

test("unfinished lessons come first, then due checks, then new topics", () => {
  const path = buildPath(profile, [
    topic("new"),
    topic("due", { mastery: 0.9, nextReview: now - 1, lastStudied: now - 3 * DAY }),
    topic("weak", { mastery: 0.2, nextReview: now - 1, lastStudied: now - DAY, lastScore: { right: 1, total: 5 } }),
    topic("open", { stage: "learn", lastStudied: now }),
  ], name, now);
  assert.deepEqual(path.map((s) => s.topicId), ["open", "weak", "due", "new"]);
  assert.match(path[1].reason, /1 of 5/);
  assert.match(path[2].reason, /3 days ago/);
});

test("new topics start with what the student asked for, then what feels hard", () => {
  const path = buildPath(profile, [
    topic("bio", { subjectId: "biology" }), topic("phys"), topic("asked", { subjectId: "biology", asked: true }),
  ], name, now);
  assert.deepEqual(path.map((s) => s.topicId), ["asked", "phys", "bio"]);
});

test("a topic that is not due yet stays off the path", () => {
  assert.equal(buildPath(profile, [topic("t", { mastery: 0.9, nextReview: now + DAY })], name, now).length, 0);
});

test("a good check spaces reviews out, a poor one brings the topic back tomorrow", () => {
  const first = afterCheck(topic("t"), 5, 5, now);
  assert.equal(first.nextReview, new Date(2027, 0, 16).getTime());
  const second = afterCheck(first, 5, 5, now);
  assert.equal(second.nextReview, new Date(2027, 0, 18).getTime());
  const poor = afterCheck(second, 1, 5, now);
  assert.equal(poor.level, 0);
  assert.equal(poor.nextReview, new Date(2027, 0, 16).getTime());
  assert.ok(poor.mastery! < second.mastery!);
});

test("today holds what fits in the student's time", () => {
  const path = buildPath(profile, ["a", "b", "c"].map((id) => topic(id)), name, now);
  assert.equal(splitToday(path, 30).today.length, 2);
  assert.equal(splitToday(path, 15).today.length, 1);
  assert.equal(splitToday(path, 30, 30).today.length, 0);
});

test("streak needs consecutive days and survives today being unfinished", () => {
  const day = (n: number) => dayKey(now - n * DAY);
  const s = { seconds: 120 };
  assert.equal(streak({ [day(1)]: s, [day(2)]: s }, now), 2);
  assert.equal(streak({ [day(0)]: s, [day(2)]: s }, now), 1);
  assert.equal(streak({ [day(2)]: s }, now), 0);
  assert.equal(streak({ [day(0)]: { seconds: 20 } }, now), 0);
});

test("exam countdown", () => {
  assert.equal(daysToExam(profile, now), 90);
  assert.equal(daysToExam({ examDate: "2026-01-01" }, now), null);
  assert.equal(daysToExam({ examDate: "" }, now), null);
});

test("cards move forward when known and return at once when not", () => {
  assert.equal(afterCard(0, true, now).due, new Date(2027, 0, 16).getTime());
  assert.deepEqual(afterCard(3, false, now), { level: 0, due: now });
});

test("excerpt picks the topic's pages", () => {
  const text = "[Page 1]\none\n\n[Page 2]\ntwo\n\n[Page 12]\ntwelve";
  assert.equal(excerpt(text, [2]), "[Page 2]\ntwo");
  assert.equal(excerpt(text, [99]), text);
  assert.equal(excerpt("plain", []), "plain");
});
