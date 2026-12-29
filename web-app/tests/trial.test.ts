import { test } from "node:test";
import assert from "node:assert/strict";
import { seal, unseal, trialStatus } from "../src/lib/server/trial.ts";
import { provision } from "../src/lib/server/cloud.ts";

test("credentials are bound to their student and purpose", () => {
  process.env.TRIAL_SECRET = "ab".repeat(32);
  const value = seal("a", "private");
  assert.equal(unseal("a", value), "private");
  assert.throws(() => unseal("b", value));
  assert.throws(() => unseal("oauth:a", value));
  assert.throws(() => unseal("a", value.slice(2)));
});
test("expired or removed credentials cannot start another trial", () => {
  assert.equal(trialStatus(null), "new");
  assert.equal(trialStatus({ expires: Date.now(), ciphertext: "x" }), "expired");
  assert.equal(trialStatus({ expires: Date.now() + 5000, ciphertext: "" }), "ended");
  assert.equal(trialStatus({ expires: Date.now() + 5000, ciphertext: "x" }), "active");
});
for (const scenario of ["paid", "unknown", "disabled", "invalid", "duplicate", "success"]) {
  test("provisioning " + scenario, async (t) => {
    const calls: string[] = [];
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
      calls.push(init.method || "GET");
      if (url.includes("/billingInfo"))
        return Response.json(scenario === "unknown" ? {} : { billingEnabled: scenario === "paid" });
      if (url.includes("/services/")) return Response.json({ state: scenario === "disabled" ? "DISABLED" : "ENABLED" });
      if (init.method === "DELETE") return Response.json({});
      if (init.method === "POST") {
        assert.deepEqual(JSON.parse(String(init.body)).restrictions.apiTargets, [
          { service: "generativelanguage.googleapis.com" },
        ]);
        return Response.json({
          done: true,
          response: { name: "projects/123/locations/global/keys/key", keyString: "test" },
        });
      }
      assert.equal(new Headers(init.headers).get("x-goog-api-key"), "test");
      return Response.json({}, { status: scenario === "invalid" ? 404 : 200 });
    });
    let saved = false;
    const ok = await provision("token", "123", "model", async (key) => {
      assert.equal(key, "test");
      saved = true;
      return scenario !== "duplicate";
    });
    assert.equal(ok, scenario === "success");
    assert.equal(saved, ["duplicate", "success"].includes(scenario));
    assert.equal(calls.includes("POST"), !["paid", "unknown", "disabled"].includes(scenario));
    assert.equal(calls.includes("DELETE"), ["invalid", "duplicate"].includes(scenario));
  });
}
