import { test } from "node:test";
import assert from "node:assert/strict";
import {
  authorizationURL,
  exchange,
  askGrok,
  pack,
  unpack,
} from "../src/lib/server/openrouter.ts";

const pending = {
  state: "nonce",
  verifier: "one-time",
  exp: Date.now() + 300000,
};
const callback = new URLSearchParams({
  state: pending.state,
  code: "single-use",
});
const expires_at = new Date(Date.now() + 86400000).toISOString();

test("OpenRouter requests capped, expiring access via S256", () => {
  const url = new URL(
    authorizationURL(
      "https://example.org/api/openrouter",
      "hash",
      pending.state,
    ),
  );
  assert.equal(url.origin, "https://openrouter.ai");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("limit"), "1");
  assert.equal(url.searchParams.get("expiration"), "7-days");
  assert.equal(url.searchParams.get("state"), pending.state);
  assert.ok(!url.href.includes(pending.verifier));
});

test("bad callbacks never exchange codes", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({}),
  );
  await assert.rejects(exchange({ ...pending, exp: 1 }, callback));
  await assert.rejects(exchange({ ...pending, state: "different" }, callback));
  await assert.rejects(exchange(pending, new URLSearchParams("error=denied")));
  assert.equal(fetch.mock.callCount(), 0);
});

test("verify key limits before accepting the connection", async (t) => {
  let data: unknown;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/keys")) {
      assert.equal(
        JSON.parse(String(init.body)).code_verifier,
        pending.verifier,
      );
      return Response.json({ key: "test-only" });
    }
    assert.equal(url, "https://openrouter.ai/api/v1/key");
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer test-only",
    );
    return Response.json({ data }, { status: data ? 200 : 401 });
  });
  for (data of [
    null,
    { limit: 1 },
    { limit: null, expires_at },
    { limit: 2, expires_at },
    { limit: 1, expires_at, limit_reset: "daily" },
    { limit: 1, expires_at: "2100-01-01" },
    { limit: 1, expires_at: "2000-01-01" },
  ])
    await assert.rejects(exchange(pending, callback));
  data = { limit: 1, expires_at };
  const linked = await exchange(pending, callback);
  process.env.TRIAL_SECRET = "ac".repeat(32);
  const cookie = pack("first", linked);
  assert.deepEqual(unpack("first", cookie), linked);
  assert.equal(unpack("second", cookie), null);
  assert.equal(unpack("first", pack("first", { ...linked, exp: 1 })), null);
});

test("only send one question to Grok, never retry a billable request", async (t) => {
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init: RequestInit) => {
      assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
      const body = JSON.parse(String(init.body));
      assert.equal(body.model, "~x-ai/grok-latest");
      assert.deepEqual(body.provider, {
        only: ["xai"],
        data_collection: "deny",
        zdr: true,
      });
      assert.deepEqual(body.messages.slice(1), [
        { role: "user", content: "What is a cell?" },
      ]);
      return Response.json({}, { status: 402 });
    },
  );
  const connection = { key: "test-only", exp: Date.parse(expires_at) };
  assert.equal((await askGrok(connection, "What is a cell?")).status, 402);
  assert.equal(
    (await askGrok({ ...connection, exp: 1 }, "Question")).status,
    401,
  );
  assert.equal(fetch.mock.callCount(), 1);
});
