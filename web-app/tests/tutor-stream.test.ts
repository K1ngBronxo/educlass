import { test } from "node:test";
import assert from "node:assert/strict";
import { routeStream, type Route, TutorError } from "../src/lib/server/tutor-stream.ts";

function tutorStream(
  open: Route["open"],
  complete: () => Promise<string | undefined>,
  signal: AbortSignal,
  firstTextMs = 18000,
) {
  return routeStream(
    [
      { name: "a", firstTextMs, open },
      {
        name: "b",
        firstTextMs,
        open: async () =>
          (async function* () {
            yield { text: await complete() };
          })(),
      },
    ],
    signal,
    () => {},
  );
}
const text = (text: string) => ({ text });
const failure = (code: string) => ({ code, message: "private detail" });
const signal = new AbortController().signal;
const unexpected = async (): Promise<never> => assert.fail("unexpected request");

test("stream preserves progressive text without an extra request", async () => {
  async function* source() {
    yield text("Hello");
    yield text(" there");
  }
  const reply = tutorStream(async () => source(), unexpected, signal);
  assert.deepEqual(await Array.fromAsync(reply), ["Hello", " there"]);
});

test("empty, interrupted and unavailable streams recover once before output", async () => {
  for (const source of [
    async function* () {
      yield text(" ");
    },
    async function* () {
      throw new TypeError("fetch failed");
    },
    async function* () {
      throw failure("UNAVAILABLE");
    },
  ]) {
    let calls = 0;
    const reply = tutorStream(
      async () => source(),
      async () => {
        calls++;
        return "answer";
      },
      signal,
    );
    assert.deepEqual(await Array.fromAsync(reply), ["answer"]);
    assert.equal(calls, 1);
  }
});

test("provider refusal or quota inside a stream is safe and never retried", async () => {
  for (const [code, status] of [
    ["RESOURCE_EXHAUSTED", 429],
    ["PERMISSION_DENIED", 403],
    ["INVALID_ARGUMENT", 400],
  ] as const) {
    async function* source() {
      throw failure(code);
    }
    await assert.rejects(
      tutorStream(async () => source(), unexpected, signal).next(),
      (e) => e instanceof TutorError && e.status === status && !e.message.includes("private detail"),
    );
  }
});

test("partial replies and cancelled turns are never replayed", async () => {
  async function* source() {
    yield text("part");
    throw failure("UNAVAILABLE");
  }
  const reply = tutorStream(async () => source(), unexpected, signal);
  assert.equal((await reply.next()).value, "part");
  await assert.rejects(reply.next(), { status: 502 });
  await assert.rejects(tutorStream(unexpected, unexpected, AbortSignal.abort()).next(), { status: 503 });
});

test("a stalled stream is cancelled before the nonstreaming recovery", async () => {
  let stopped = false;
  const reply = tutorStream(
    (attempt) =>
      new Promise((_, reject) => {
        attempt.addEventListener("abort", () => {
          stopped = true;
          reject(attempt.reason);
        });
      }),
    async () => {
      assert.ok(stopped);
      return "Recovered";
    },
    signal,
    10,
  );
  assert.deepEqual(await Array.fromAsync(reply), ["Recovered"]);
});

test("high demand followed by timeout retains Google's capacity explanation", async () => {
  const busy = async (): Promise<never> => {
    throw { status: 503, message: "high demand" };
  };
  const slow = async (): Promise<never> => {
    throw { status: 504 };
  };
  await assert.rejects(tutorStream(busy, slow, signal).next(), /high demand/);
  const denied = async (): Promise<never> => {
    throw { status: 403 };
  };
  await assert.rejects(tutorStream(busy, denied, signal).next(), { status: 403 });
});
