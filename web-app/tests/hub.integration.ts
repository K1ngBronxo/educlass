import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import schema from "../convex/schema";
import { TRACK_IDS } from "../src/lib/tracks";
const secret = "local-test-only-study-hub-fixture";
process.env.BACKEND_SECRET = secret;
function hub() {
  const t = convexTest(schema, {
    "./_generated/api.js": async () => ({}),
    "./together.ts": () => import("../convex/together"),
    "./campus.ts":()=>import("../convex/campus"),
    "./connect.ts":()=>import("../convex/connect"),
    "./files.ts": () => import("../convex/files"),
    "./schools.ts": () => import("../convex/schools"),
    "./family.ts": () => import("../convex/family"),
    "./account.ts": () => import("../convex/account"),
    "./backend.ts": () => import("../convex/backend"),
  });
  const fn = (key: string) => {
    const [file, name] = key.includes(".") ? key.split(".") : ["together", key];
    return anyApi[file][name];
  };
  return {
    t,
    mutate: (uid: string, key: string, args = {}) => t.mutation(fn(key), { uid, secret, ...args }),
    query: (uid: string, key: string, args = {}) => t.query(fn(key), { uid, secret, ...args }),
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
  assert.equal(board.champions.find((c) => c.subject === "maths").alias, "Owl 1");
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
  for (const subject of TRACK_IDS) {
    const qs = paper("2026-12-28", subject);
    assert.equal(qs.length, 5);
    for (const q of qs) assert.equal(new Set(q.options).size, 4);
  }
});

test("every weekly paper for ten years has one right answer among four different ones", async () => {
  const { paper } = await import("../convex/challenges");
  for (let w = 0; w < 520; w++) {
    const week = new Date(Date.UTC(2026, 11, 28) + w * 604800000).toISOString().slice(0, 10);
    for (const subject of TRACK_IDS) {
      const qs = paper(week, subject);
      assert.equal(new Set(qs.map((q) => q.prompt)).size, 5);
      for (const q of qs) {
        assert.equal(new Set(q.options).size, 4, q.prompt);
        assert.ok(q.answer >= 0 && q.answer < 4 && q.why);
        assert.ok(!q.options.some((o) => /^(GH₵)?-|^(GH₵)?0( |$)/.test(o)), q.prompt + q.options.join());
      }
    }
  }
});

test("scoring rewards beating your own usual result, and never punishes a full mark", async () => {
  const { points, usualScore, weeksInRow } = await import("../convex/challenges");
  assert.ok(points(3, 3, 2) > points(3, 3, 4));
  assert.ok(points(5, 5, 5) >= points(4, 5, 1));
  const runs = [1, 2, 3].map((first, i) => ({ subject: "maths", first, week: `2026-12-0${i + 1}` }));
  assert.equal(usualScore(runs, "maths", "2026-12-09"), 2);
  assert.equal(usualScore(runs, "english", "2026-12-09"), null);
  assert.equal(weeksInRow(["2026-12-14", "2026-12-21"], "2026-12-28"), 2);
  assert.equal(weeksInRow(["2026-12-14"], "2026-12-28"), 0);
});

async function klass(h: ReturnType<typeof hub>) {
  for (const uid of ["teacher", "learner", "other", "parent"]) await h.mutate(uid, "hello", { name: uid, code: uid });
  const group = await h.mutate("teacher", "makeGroup", { teacher: true, code: "class", name: "Bio", parent: null, people: [] });
  for (const uid of ["learner", "other"]) await h.mutate(uid, "joinGroup", { code: "class" });
  await h.mutate("parent", "joinGroup", { code: "class", parentRole: true });
  return group as string;
}
const put = (h: ReturnType<typeof hub>, text: string) =>
  h.t.run((ctx) => (ctx as unknown as { storage: { store: (b: Blob) => Promise<string> } }).storage.store(new Blob([text])));
const stored = (h: ReturnType<typeof hub>) =>
  h.t.run(async (ctx) => (await (ctx as unknown as { db: { system: { query: (t: string) => { collect: () => Promise<unknown[]> } } } }).db.system.query("_storage").collect()).length);

test("files: a class holds 50 MB", async () => {
  const h = hub();
  const group = await klass(h);
  const MB = 1024 * 1024;
  const id = await h.mutate("teacher", "files.keep", { group, name: "A.pdf", kind: "pdf", folder: "", replace: "", storage: await put(h, "one") });
  await h.t.run((ctx) => (ctx as unknown as { db: { patch: (id: string, v: object) => Promise<void> } }).db.patch(id, { size: 47 * MB }));
  await h.mutate("teacher", "files.slot", { group, size: 3 * MB, replace: "" });
  await assert.rejects(h.mutate("teacher", "files.slot", { group, size: 3 * MB + 1, replace: "" }), /used all its file space/);
});

test("files: teachers add, members open, outsiders cannot, and bytes go with the last copy", async () => {
  const h = hub();
  const group = await klass(h);
  const file = { group, name: "Cells.pdf", kind: "pdf", folder: "Week 1", replace: "" };
  await assert.rejects(h.mutate("learner", "files.slot", { group, size: 10, replace: "" }));
  await assert.rejects(h.mutate("stranger", "files.slot", { group, size: 10, replace: "" }));
  await assert.rejects(h.mutate("teacher", "files.slot", { group, size: 5 * 1024 * 1024 + 1, replace: "" }), /over 5 MB/);
  await h.mutate("teacher", "files.slot", { group, size: 5 * 1024 * 1024, replace: "" });
  const storage = await put(h, "one");
  await assert.rejects(h.mutate("learner", "files.keep", { ...file, storage }));
  const id = await h.mutate("teacher", "files.keep", { ...file, storage });
  await assert.rejects(h.mutate("teacher", "files.keep", { ...file, storage }), "the same upload cannot be claimed twice");
  assert.equal(await h.query("teacher", "files.arrived", { storage }), null);
  assert.equal((await h.query("learner", "files.open", { id })).name, "Cells.pdf");
  assert.equal((await h.query("parent", "files.open", { id })).name, "Cells.pdf");
  assert.equal(await h.query("stranger", "files.open", { id }), null);
  await assert.rejects(h.mutate("learner", "files.drop", { id }));
  await assert.rejects(h.mutate("learner", "files.change", { id, name: "x", folder: "" }));
  const own = await h.mutate("learner", "files.save", { id });
  assert.equal(await h.mutate("learner", "files.save", { id }), own);
  await assert.rejects(h.mutate("stranger", "files.save", { id }));
  assert.equal(await h.query("other", "files.open", { id: own }), null);
  // Replacing keeps the same place, and the student's saved copy stays as it was.
  const next = await h.mutate("teacher", "files.keep", { ...file, name: "Cells 2.pdf", storage: await put(h, "two"), replace: id });
  assert.equal(next, id);
  assert.equal(await stored(h), 2);
  const task = await h.mutate("teacher", "setTask", { group, kind: "material", title: "Read", body: "", due: 0, questions: [], file: id });
  assert.equal((await h.query("learner", "coursework", { group })).items[0].file.name, "Cells 2.pdf");
  await h.mutate("teacher", "files.drop", { id });
  assert.equal((await h.query("learner", "coursework", { group })).items[0].file, null);
  assert.equal(await stored(h), 1);
  assert.equal((await h.query("learner", "files.open", { id: own })).name, "Cells.pdf");
  await h.mutate("learner", "files.drop", { id: own });
  assert.equal(await stored(h), 0);
  await h.mutate("teacher", "dropTask", { group, task });
  assert.equal((await h.query("teacher", "coursework", { group })).items.length, 0);
});

test("teachers can edit work, hand it back and see answers; students see answers after the deadline", async () => {
  const h = hub();
  const group = await klass(h);
  const quiz = { group, kind: "quiz", title: "Q", body: "", due: Date.now() + 60_000, topic: "Cells", questions: [{ prompt: "2 + 2", options: ["1", "2", "3", "4"], answer: 3 }] };
  const task = await h.mutate("teacher", "setTask", quiz);
  await assert.rejects(h.mutate("learner", "editTask", { group, task, title: "x", body: "", due: 0 }));
  await assert.rejects(h.mutate("learner", "dropTask", { group, task }));
  await h.mutate("teacher", "editTask", { group, task, title: "Quiz 1", body: "", due: quiz.due, topic: "Cell division" });
  await h.mutate("learner", "handIn", { group, task, response: "", answers: [1] });
  const mine = (await h.query("learner", "coursework", { group })).items[0];
  assert.equal(mine.title, "Quiz 1");
  assert.equal(mine.questions[0].answer, undefined);
  const seen = (await h.query("teacher", "coursework", { group })).items[0];
  assert.equal(seen.questions[0].answer, 3);
  assert.deepEqual(seen.results[0].answers, [1]);
  const submission = seen.results[0].id;
  await h.mutate("teacher", "markWork", { group, submission, score: 100, feedback: "Count again" });
  const after = (await h.query("learner", "coursework", { group })).items[0].results[0];
  assert.equal(after.score, 0, "a teacher cannot change a quiz score");
  assert.equal(after.feedback, "Count again");
  await assert.rejects(h.mutate("learner", "reopen", { group, submission }));
  await h.mutate("teacher", "reopen", { group, submission });
  await h.mutate("learner", "handIn", { group, task, response: "", answers: [3] });
  assert.equal((await h.query("learner", "coursework", { group })).items[0].results[0].score, 100);
  await assert.rejects(h.mutate("teacher", "makeAdmin", { group, person: "parent" }));
});

test("a school means nothing until EduClass checks it, and its administrator approves each teacher", async () => {
  const h = hub();
  const group = await klass(h);
  await h.mutate("head", "hello", { name: "Head", code: "head" });
  await h.mutate("head", "schools.askSchool", { name: "Test SHS", region: "Volta", post: "Head", proof: "call", code: "S-1" });
  await assert.rejects(h.mutate("teacher", "schools.joinSchool", { code: "S-1" }));
  assert.equal((await h.query("head", "schools.mySchool")).code, "");
  await assert.rejects(h.query("head", "schools.schoolDesk", { owner: false }));
  const school = (await h.query("boss", "schools.schoolDesk", { owner: true }))[0].id;
  await assert.rejects(h.mutate("head", "schools.decideSchool", { owner: false, school, yes: true }));
  await h.mutate("boss", "schools.decideSchool", { owner: true, school, yes: true });
  await h.mutate("teacher", "schools.joinSchool", { code: "S-1" });
  const label = async () => (await h.query("learner", "group", { group })).school;
  assert.equal(await label(), "", "asking to join is not enough");
  await assert.rejects(h.mutate("teacher", "schools.answerStaff", { school, person: "teacher", answer: "yes" }));
  await h.mutate("head", "schools.answerStaff", { school, person: "teacher", answer: "yes" });
  assert.equal(await label(), "Test SHS");
  await assert.rejects(h.mutate("head", "schools.leaveSchool"));
  await h.mutate("head", "schools.answerStaff", { school, person: "teacher", answer: "remove" });
  assert.equal(await label(), "");
  await h.mutate("boss", "schools.decideSchool", { owner: true, school, yes: false });
  await assert.rejects(h.mutate("teacher", "schools.joinSchool", { code: "S-1" }));
});

test("a parent sees marks only after the student agrees, and never the student's answers", async () => {
  const h = hub();
  const group = await klass(h);
  const task = await h.mutate("teacher", "setTask", { group, kind: "homework", title: "Essay", body: "Write", due: 0, questions: [] });
  await h.mutate("learner", "handIn", { group, task, response: "my private words", answers: [] });
  await h.mutate("learner", "family.familyCode", { code: "P-1" });
  await assert.rejects(h.mutate("learner", "family.claimChild", { code: "P-1" }));
  await h.mutate("parent", "family.claimChild", { code: "P-1" });
  await assert.rejects(h.mutate("stranger", "family.claimChild", { code: "P-1" }));
  const id = (await h.query("parent", "family.family")).children[0].id;
  await assert.rejects(h.query("parent", "family.childReport", { id }));
  await assert.rejects(h.mutate("parent", "family.answerFamily", { id, yes: true }));
  await h.mutate("learner", "family.answerFamily", { id, yes: true });
  const report = await h.query("parent", "family.childReport", { id });
  assert.equal(report.classes[0].work[0].title, "Essay");
  assert.ok(!JSON.stringify(report).includes("private words"));
  await assert.rejects(h.query("stranger", "family.childReport", { id }));
  await h.mutate("learner", "family.answerFamily", { id, yes: false });
  await assert.rejects(h.query("parent", "family.childReport", { id }));
});

test("an avatar can only wear what has been earned", async () => {
  const { readLook, writeLook, PART_IDS } = await import("../src/lib/avatar");
  const h = hub();
  const look = { ...readLook("", "x"), frame: 2, outfit: 8, hair: 5 };
  const wear = () => h.mutate("s", "hello", { name: "S", code: "s", avatar: writeLook(look) });
  let got = readLook(await wear());
  assert.deepEqual([got.frame, got.outfit, got.hair], [0, 0, 5]);
  const changes = Array.from({ length: 60 }, (_, i) => ({ key: "attempt:" + i, data: "{}", updatedAt: 1, deleted: false }));
  await h.mutate("s", "backend.push", { changes });
  got = readLook(await wear());
  assert.deepEqual([got.frame, got.outfit], [2, 0]);
  assert.equal(writeLook(look).length, PART_IDS.length);
  assert.deepEqual(readLook("not a code", "a"), readLook(undefined, "a"));
});

test("deleting an account removes everything and leaves everyone else alone", async () => {
  const h = hub();
  const group = await klass(h);
  await h.t.mutation(anyApi.backend.createAccount, { secret, email: "l@example.com", uid: "learner", passwordHash: "x" });
  await h.mutate("learner", "backend.push", { changes: Array.from({ length: 20 }, (_, i) => ({ key: "card:" + i, data: "{}", updatedAt: 1, deleted: false })) });
  await h.mutate("other", "backend.push", { changes: [{ key: "card:1", data: "{}", updatedAt: 1, deleted: false }] });
  for (const uid of ["learner", "other"]) await h.mutate(uid, "say", { group, text: uid });
  const task = await h.mutate("teacher", "setTask", { group, kind: "homework", title: "A", body: "B", due: 0, questions: [] });
  for (const uid of ["learner", "other"]) await h.mutate(uid, "handIn", { group, task, response: uid, answers: [] });
  await h.mutate("learner", "files.keep", { storage: await put(h, "mine"), group: "", name: "a.txt", kind: "txt", folder: "", replace: "" });
  await h.mutate("learner", "family.familyCode", { code: "P-9" });
  const { week } = await h.query("learner", "arena", { scope: "world", subject: "maths", monthly: false, group: "" });
  for (const uid of ["learner", "other"]) {
    await h.mutate(uid, "contestSettings", { visible: true, school: "Alpha", region: "East", alias: uid, icon: 0 });
    await h.mutate(uid, "compete", { subject: "maths", week, attempt: 0, answers: [0, 0, 0, 0, 0] });
  }
  let turns = 0;
  while (!(await h.mutate("learner", "account.erase", { email: "l@example.com", code: "G-NEW" }))) assert.ok(++turns < 30);
  const left = await h.t.run(async (raw) => {
    const db = (raw as unknown as { db: { query: (t: string) => { collect: () => Promise<Record<string, unknown>[]> } } }).db;
    const out: string[] = [];
    for (const table of Object.keys(schema.tables))
      for (const row of await db.query(table).collect())
        if (table !== "closed" && Object.values(row).includes("learner")) out.push(table);
    return out;
  });
  assert.deepEqual(left, []);
  assert.equal(await stored(h), 0);
  const board = await h.query("other", "arena", { scope: "teams", subject: "maths", monthly: false, group: "" });
  assert.equal(board.schools[0].players, 1);
  assert.equal((await h.query("teacher", "coursework", { group })).items[0].results.length, 1);
  assert.equal((await h.query("other", "group", { group })).messages.length, 1);
  assert.ok((await h.query("learner", "account.closedAt")) > 0);
});

async function friends(){
 const h=hub();
 for(const uid of ["a","b","c"]){
 await h.mutate(uid,"hello",{name:uid,code:"code"+uid});
 await h.mutate(uid,"backend.push",{changes:[{key:"profile:me",data:JSON.stringify({role:"student",age:16}),updatedAt:1,deleted:false}]});
 }
 await h.mutate("b","connect.claimTag",{handle:"@StudyPal"});
 await h.mutate("a","askFriend",{code:"@studypal"});
 await assert.rejects(h.query("a","connect.thread",{other:"b",before:0}));
 await h.mutate("b","answerFriend",{other:"a",answer:"yes"});
 return h
}
test("unique usernames, age checks, reports, blocking and paginated study messages",async()=>{
const h=await friends();
await assert.rejects(h.mutate("a","connect.claimTag",{handle:"StudyPal"}));
const post={other:"b",subject:"biology",text:"What is a cell?"};
await assert.rejects(h.mutate("c","connect.sendDirect",post));
await assert.rejects(h.mutate("a","connect.sendDirect",{...post,text:"x".repeat(1001)}));
for(let i=0;i<22;i++)await h.mutate("a","connect.sendDirect",post);
const feed=await h.query("b","connect.thread",{other:"a",before:0});
assert.equal(feed.rows.length,20);assert.ok(feed.more);
assert.equal((await h.query("b","connect.thread",{other:"a",before:feed.rows[0].at})).rows.length,2);
await h.mutate("b","connect.flagDirect",{message:feed.rows[0].id});
await assert.rejects(h.query("b","connect.flags",{owner:false}));
assert.equal((await h.query("admin","connect.flags",{owner:true})).length,1);
await h.mutate("b","backend.push",{changes:[{key:"profile:me",data:JSON.stringify({age:22,role:"student"}),updatedAt:2,deleted:false}]});
await assert.rejects(h.mutate("a","connect.sendDirect",post));
await h.mutate("b","answerFriend",{other:"a",answer:"block"});
await assert.rejects(h.query("a","connect.thread",{other:"b",before:0}));
});
test("media stays private, then expiry frees both the blob and its database row",async()=>{
const h=await friends();
const media=await h.t.run(ctx=>(ctx as any).storage.store(new Blob(["image fixture"],{type:"image/jpeg"})));
await h.mutate("a","connect.sendDirect",{other:"b",text:"Explain this diagram",subject:"biology",media,mime:"image/jpeg"});
const row=(await h.query("b","connect.thread",{other:"a",before:0})).rows[0];
await assert.rejects(h.query("c","connect.mediaLink",{message:row.id}));
assert.ok(await h.query("b","connect.mediaLink",{message:row.id}));
assert.equal(await h.query("c","files.arrived",{storage:media}),null);
await h.mutate("a","files.discard",{storage:media});
assert.equal(await stored(h),1);
await h.t.run(async ctx=>{
const msg=await ctx.db.query("direct").unique();
assert.ok(msg?.expires && Math.abs(msg.expires-Date.now()-7*86400000)<5000);
assert.equal((await ctx.db.query("chatSpace").unique())?.bytes,13);
await ctx.db.patch(msg._id,{expires:Date.now()-1000});
});
await assert.rejects(h.query("b","connect.mediaLink",{message:row.id}));
await h.t.mutation(anyApi.connect.expire,{});
assert.equal(await stored(h),0);
assert.equal(await h.t.run(ctx=>ctx.db.query("direct").unique()),null);
assert.equal((await h.t.run(ctx=>ctx.db.query("chatSpace").unique()))?.bytes,0);
});
test("room changes cannot overwrite concurrent edits and public posts require review",async()=>{
const h=await friends();
const group=await h.mutate("a","makeGroup",{code:"room",name:"Maths",people:[],parent:null});
await assert.rejects(h.query("c","connect.room",{group}));
await h.mutate("b","joinGroup",{code:"room"});
const edit={group,revision:0,notes:"Sets",drawing:"M1 2L3 4",minutes:25,book:"",page:1};
await h.mutate("a","connect.updateRoom",edit);
await assert.rejects(h.mutate("b","connect.updateRoom",edit));
assert.equal((await h.query("b","connect.room",{group})).notes,"Sets");
await h.mutate("b","campus.contribute",{scope:"Ghana",subject:"biology",kind:"Question",text:"How do cells grow?",reply:""});
assert.equal((await h.query("a","campus.campus",{scope:"Ghana",owner:false})).rows.length,0);
const id=(await h.query("admin","campus.campus",{scope:"Review",owner:true})).rows[0].id;
await assert.rejects(h.mutate("b","campus.bulletinAction",{owner:false,id,op:"approve"}));
await h.mutate("admin","campus.bulletinAction",{owner:true,id,op:"approve"});
assert.equal((await h.query("a","campus.campus",{scope:"Ghana",owner:false})).rows.length,1)
})
test("chat photo and shared byte caps reject excess media without blocking text",async()=>{
const h=await friends();
const blob=(n:number)=>h.t.run(ctx=>(ctx as any).storage.store(new Blob([new Uint8Array(n)],{type:"image/jpeg"})));
const input={other:"b",text:"Review this diagram",subject:"biology"};
const oversized=await blob(300001);
await assert.rejects(h.mutate("a","connect.sendDirect",{...input,media:oversized,mime:"image/jpeg"}));
await h.t.run(ctx=>ctx.db.insert("chatSpace",{bytes:256000000}));
const photo=await blob(15);
await assert.rejects(h.mutate("a","connect.sendDirect",{...input,media:photo,mime:"image/jpeg"}));
await h.mutate("a","connect.sendDirect",input);
const feed=await h.query("b","connect.thread",{other:"a",before:0});
assert.equal((await h.query("b","home")).friends[0].unread,true);
await h.mutate("b","connect.markRead",{other:"a",latest:feed.rows[0].id});
assert.equal((await h.query("b","home")).friends[0].unread,false);
await h.mutate("b","answerFriend",{other:"a",answer:"block"});
await assert.rejects(h.query("a","connect.thread",{other:"b",before:0}));
});
