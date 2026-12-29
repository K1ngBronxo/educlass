import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import schema from "../convex/schema";
const secret = "local-test-only-study-hub-fixture";
process.env.BACKEND_SECRET = secret;
function hub() {
  const t = convexTest(schema, { "./_generated/api.js": async () => ({}), "./together.ts": () => import("../convex/together") });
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
  const thread = await mutate("s", "publish", { group, kind: "question", thread: "", title: "Sensors", text: "How do they work?" });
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
