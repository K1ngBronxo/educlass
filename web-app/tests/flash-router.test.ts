import assert from "node:assert/strict";
import { test } from "node:test";
import { FlashRouter, flashChoices } from "../src/lib/server/flash-router.ts";
import { routeStream } from "../src/lib/server/tutor-stream.ts";

const names = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
const list = async () => names.map((name) => ({ name: "models/" + name, supportedActions: ["generateContent"] }));
test("prefers newest full Flash with current Lite and earlier full Flash as alternatives", async () => {
  const bad = ["gemini-9-pro", "gemini-9-flash-preview", "gemini-9-flash-image"].map((name) => ({
    name,
    supportedActions: ["generateContent"],
  }));
  assert.deepEqual(
    flashChoices([...(await list()), ...bad, { name: "gemini-8-flash", supportedActions: ["embedContent"] }]),
    names,
  );
});

test("metadata coalesces, slow routes lose priority, and cooldowns are isolated", async () => {
  const router = new FlashRouter();
  let calls = 0;
  async function load() {
    calls++;
    return list();
  }
  await Promise.all([router.candidates(load, "quick"), router.candidates(load, "quick")]);
  assert.equal((await router.candidates(load, "quick"))[0], names[1]);
  router.record("quick", names[1], 2900);
  assert.equal((await router.candidates(load, "quick"))[0], names[0]);
  router.record("quick", names[0], null);
  assert.equal((await router.candidates(load, "quick"))[0], names[2]);
  router.record("quick", names[1], 150);
  router.record("quick", names[0], null);
  assert.equal((await router.candidates(load, "quick"))[0], names[1]);
  assert.equal((await router.candidates(load, "deep"))[0], names[1]);
  assert.equal((await router.candidates(load, "photo"))[0], names[0]);
  assert.equal((await router.candidates(load, "json"))[0], names[0]);
  assert.equal(calls, 1);
  assert.equal((await new FlashRouter().candidates(list, "quick"))[0], names[1]);
});
test("provider overload and a hung model move to a third route without duplicate output", async () => {
  const attempts: string[] = [];
  const answer = routeStream(
    names.map((name, i) => ({
      name,
      firstTextMs: 25,
      open: async () => {
        if (i === 0) throw { status: 503 };
        if (i === 1) return new Promise<never>(() => {});
        return (async function* () {
          yield { text: "Accra" };
        })();
      },
    })),
    new AbortController().signal,
    (name) => attempts.push(name),
  );
  assert.deepEqual(await Array.fromAsync(answer), ["Accra"]);
  assert.deepEqual(attempts, names);
});

test("only a confirmed model-specific quota allows trying a different eligible model", async () => {
  const scoped = { quotaDimensions: { model: names[0] }, quotaId: "GenerateRequestsPerDayPerProjectPerModel" };
  const request = (violations: unknown[]) =>
    routeStream(
      [
        {
          name: names[0],
          firstTextMs: 100,
          open: async () => {
            throw { status: 429, message: JSON.stringify({ error: { details: [{ violations }] } }) };
          },
        },
        {
          name: names[1],
          firstTextMs: 100,
          open: async () =>
            (async function* () {
              yield { text: "answer" };
            })(),
        },
      ],
      new AbortController().signal,
      () => {},
    );
  assert.deepEqual(await Array.fromAsync(request([scoped])), ["answer"]);
  await assert.rejects(request([scoped, { quotaId: "PerProject" }]).next(), { status: 429 });
  await assert.rejects(request([]).next(), { status: 429 });
});

test("SDK streaming array errors retain the named model quota scope", async () => {
  const quotaDimensions = { model: "models/" + names[0] };
  const message = JSON.stringify([{ error: { details: [{ violations: [{ quotaDimensions }] }] } }]);
  const routes = [
    {
      name: names[0],
      firstTextMs: 100,
      open: async () => {
        throw { status: 429, message };
      },
    },
    {
      name: names[1],
      firstTextMs: 100,
      open: async () =>
        (async function* () {
          yield { text: "ready" };
        })(),
    },
  ];
  assert.deepEqual(await Array.fromAsync(routeStream(routes, new AbortController().signal, () => {})), ["ready"]);
});

test("text routing offers a second Lite option when full Flash is busy", async () => {
  const load = async () => [
    ...(await list()),
    { name: "gemini-3.1-flash-lite", supportedActions: ["generateContent"] },
  ];
  const order = await new FlashRouter().candidates(load, "deep");
  assert.deepEqual(order.slice(0, 3), [names[1], names[0], "gemini-3.1-flash-lite"]);
});
