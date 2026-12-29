import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import schema from "../convex/schema";
const secret = "local-test-only-study-hub-fixture";
process.env.BACKEND_SECRET = secret;
function hub() {
  const t = convexTest(schema, {
    "./_generated/api.js": async () => ({}),
    "./together.ts": () => import("../convex/together"),
  });
  return {
    mutate: (uid: string, key: string, args = {}) => t.mutation(anyApi.together[key], { uid, secret, ...args }),
    query: (uid: string, key: string, args = {}) => t.query(anyApi.together[key], { uid, secret, ...args }),
  };
}
test("teacher controls invites, membership and private discussions", async () => {
  const { mutate, query } = hub();
  const code = "G-TEST2345";
  const group = await mutate("t", "makeGroup", {
    code,
    name: "Control loops",
    subjectId: "robotics",
    teacher: true,
    parent: null,
    people: [],
  });
  await assert.rejects(query("s", "board", { group }));
  await mutate("s", "joinGroup", { code });
  await mutate("p", "joinGroup", { code, parentRole: true });
  const room = await query("s", "group", { group });
  assert.equal(room.teacher, "t");
  assert.equal(room.code, "");
  assert.equal(room.members.find((m) => m.uid === "p").parentRole, true);
  await assert.rejects(mutate("p", "rotateCode", { group, code: "G-TEST5678" }));
  const thread = await mutate("s", "publish", {
    group,
    kind: "question",
    thread: "",
    title: "Sensors",
    text: "How do they work?",
  });
  await mutate("t", "publish", { group, kind: "answer", thread, title: "", text: "Measure light." });
  assert.equal((await query("p", "board", { group }))[0].replies[0].teacher, true);
  assert.equal((await query("s", "group", { group })).messages.length, 0);
  await mutate("p", "dropMessage", { message: thread });
  assert.equal((await query("p", "board", { group })).length, 0);
  assert.equal((await query("t", "board", { group }))[0].reported, true);
  await mutate("t", "leave", { person: "s", group, code: "G-TEST5678" });
  await assert.rejects(mutate("s", "joinGroup", { code }));
  await assert.rejects(query("s", "board", { group }));
  await mutate("t", "dropMessage", { message: thread });
  assert.deepEqual(await query("t", "board", { group }), []);
});
test("only mutual selections are visible to accepted friends", async () => {
  const { mutate, query } = hub();
  for (const uid of ["a", "b"]) {
    await mutate(uid, "hello", { name: uid, code: uid });
    await mutate(uid, "matchSubjects", { subjects: ["physics", uid] });
  }
  await mutate("a", "askFriend", { code: "b" });
  assert.deepEqual((await query("b", "home")).asks[0].shared, []);
  await mutate("b", "answerFriend", { other: "a", answer: "yes" });
  assert.deepEqual((await query("a", "home")).friends[0].shared, ["physics"]);
  await mutate("b", "matchSubjects", { subjects: [] });
  assert.deepEqual((await query("a", "home")).friends[0].shared, []);
});

test("registered students submit once, only the teacher grades and results stay private", async () => {
  const { mutate, query } = hub();
  const group = await mutate("teacher", "makeGroup", {
    teacher: true,
    code: "class",
    name: "Robotics",
    parent: null,
    people: [],
  });
  const reg = { group, label: "Learner A", code: "seat", cancel: "" };
  await assert.rejects(mutate("outsider", "enrol", reg));
  await mutate("teacher", "enrol", reg);
  await mutate("learner", "joinGroup", { code: "seat" });
  await assert.rejects(mutate("second", "joinGroup", { code: "seat" }));
  await mutate("second", "joinGroup", { code: "class" });
  await mutate("parent", "joinGroup", { code: "class", parentRole: true });
  const hw = { group, kind: "homework", title: "A", body: "Explain", due: 0, questions: [] };
  await assert.rejects(mutate("learner", "setTask", hw));
  const task = await mutate("teacher", "setTask", hw);
  const work = { group, task, response: "private text", answers: [] };
  await assert.rejects(mutate("parent", "handIn", work));
  await mutate("learner", "handIn", work);
  await assert.rejects(mutate("learner", "handIn", work));
  const view = (uid: string) => query(uid, "coursework", { group });
  assert.equal((await view("second")).items[0].results.length, 0);
  assert.equal((await view("parent")).items[0].results.length, 0);
  const data = await view("teacher");
  assert.equal(data.roster.length, 2);
  assert.equal(data.roster.find((s) => s.uid === "learner").label, reg.label);
  const grade = { group, submission: data.items[0].results[0].id, score: 56, feedback: "Review chapter 1" };
  await assert.rejects(query("second", "review", { group, submission: grade.submission }));
  assert.equal((await query("teacher", "review", { group, submission: grade.submission })).response, work.response);
  await assert.rejects(mutate("second", "markWork", grade));
  await mutate("teacher", "markWork", grade);
  assert.equal((await view("learner")).items[0].results[0].feedback, grade.feedback);
  const quiz = await mutate("teacher", "setTask", {
    ...hw,
    kind: "quiz",
    questions: [{ prompt: "2 + 2", options: ["1", "2", "3", "4"], answer: 3 }],
  });
  assert.equal((await view("learner")).items[0].questions[0].answer, undefined);
  await mutate("learner", "handIn", { ...work, task: quiz, answers: [3] });
  assert.equal((await view("learner")).items[0].results[0].score, 100);
  await assert.rejects(mutate("teacher", "setTask", { ...hw, due: 1 }));
});

test("weekly contests reward improvement, hide answers and respect opt-out across rankings", async () => {
  const { mutate, query } = hub();
  const args = { scope: "world", subject: "maths", monthly: false, group: "" };
  const view = (more = {}) => query("a", "arena", { ...args, ...more });
  const { week, questions } = await view();
  assert.ok(questions.every((q) => q.answer === null));
  const { paper, periods } = await import("../convex/challenges");
  assert.equal(periods(Date.UTC(2026, 0, 1)).week, "2025-12-29");
  const keys = paper(week, "maths").map((q) => q.answer);
  const first = { subject: "maths", week, attempt: 0, answers: keys.map((n) => (n + 1) % 4) };
  await mutate("a", "compete", first);
  await assert.rejects(mutate("a", "compete", first));
  assert.equal((await view()).runs[0].xp, 20);
  assert.deepEqual((await view()).leaders, []);
  const settings = { visible: true, school: "Alpha", region: "East", alias: "Owl 1", icon: 2 };
  await mutate("a", "contestSettings", settings);
  await mutate("b", "contestSettings", { ...settings, school: "Beta", alias: "Lynx 2" });
  await mutate("b", "compete", first);
  await mutate("a", "compete", { ...first, attempt: 1, answers: keys });
  await assert.rejects(mutate("a", "compete", { ...first, attempt: 2, answers: keys }));
  const board = await view({ monthly: true });
  assert.equal(board.schools.length, 2);
  assert.ok(board.leaders[0].xp > board.leaders[1].xp);
  assert.equal(board.champions[0], "Owl 1");
  assert.equal((await view({ scope: "school" })).leaders.length, 1);
  assert.equal((await view({ scope: "region" })).leaders.length, 2);
  await assert.rejects(view({ scope: "class", group: "unrelated" }));
  await mutate("a", "contestSettings", { ...settings, visible: false });
  assert.equal((await view()).leaders.length, 1);
  assert.equal((await view({ monthly: true })).schools.length, 1);
});

test("a perfect first round ties the maximum improvement reward", async () => {
  const { points, paper } = await import("../convex/challenges");
  assert.equal(points(5, 5), points(3, 5));
  assert.ok(points(1, 3) > points(3, 3));
  for (const subject of ["science", "maths"]) {
    const qs = paper("2026-12-28", subject);
    assert.equal(qs.length, 5);
    for (const q of qs) assert.equal(new Set(q.options).size, 4);
  }
});
