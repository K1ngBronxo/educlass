import { test } from "node:test";
import assert from "node:assert/strict";
import { tutorStream, TutorError } from "../src/lib/server/tutor-stream.ts";

const text = (text: string) => ({ event_type: "step.delta", delta: { type: "text", text } });
const failure = (code: string) => ({ event_type: "error", error: { code, message: "private detail" } });
const signal = new AbortController().signal;
const unexpected = async (): Promise<never> => assert.fail("unexpected request");

test("stream preserves progressive text without an extra request", async () => {
  async function* source() { yield text("Hello"); yield text(" there"); }
  const reply = tutorStream(async () => source(), unexpected, signal);
  assert.deepEqual(await Array.fromAsync(reply), ["Hello", " there"]);
});

test("empty, interrupted and unavailable streams recover once before output", async () => {
  for (const source of [
    async function* () { yield text(" "); },
    async function* () { throw new TypeError("fetch failed"); },
    async function* () { yield failure("UNAVAILABLE"); },
  ]) {
    let calls = 0;
    const reply = tutorStream(async () => source(), async () => { calls++; return "answer"; }, signal);
    assert.deepEqual(await Array.fromAsync(reply), ["answer"]);
    assert.equal(calls, 1);
  }
});

test("provider refusal or quota inside a stream is safe and never retried", async () => {
  for (const [code, status] of [["RESOURCE_EXHAUSTED", 429], ["PERMISSION_DENIED", 403], ["INVALID_ARGUMENT", 400]] as const) {
    async function* source() { yield failure(code); }
    await assert.rejects(tutorStream(async () => source(), unexpected, signal).next(),
      (e) => e instanceof TutorError && e.status === status && !e.message.includes("private detail"));
  }
});

test("partial replies and cancelled turns are never replayed", async () => {
  async function* source() { yield text("part"); yield failure("UNAVAILABLE"); }
  const reply = tutorStream(async () => source(), unexpected, signal);
  assert.equal((await reply.next()).value, "part");
  await assert.rejects(reply.next(), { status: 502 });
  await assert.rejects(tutorStream(unexpected, unexpected, AbortSignal.abort()).next(), { status: 503 });
});
