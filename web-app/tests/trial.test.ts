import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isTrialExempt,
  isTrialUnlocked,
  requiresTrialConsent,
  seal,
  TRIAL_EXEMPT_EMAIL,
  trialStatus,
  unseal,
} from "../src/lib/server/trial.ts";
import { autoProvision, CloudError, eligible, provision } from "../src/lib/server/cloud.ts";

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

test("only verified Google sign-in for brianbronxo000@gmail.com is excluded from the forced trial flow", () => {
  assert.equal(TRIAL_EXEMPT_EMAIL, "brianbronxo000@gmail.com");
  assert.equal(isTrialExempt({ email: "brianbronxo000@gmail.com", provider: "google" }), true);
  assert.equal(isTrialExempt({ email: "  BrianBronxo000@Gmail.com ", provider: "google" }), true);
  assert.equal(isTrialExempt({ email: "brianbronxo000@gmail.com", provider: "email" }), false);
  assert.equal(isTrialExempt({ email: "brianbronxo000@gmail.com", provider: "guest" }), false);
  assert.equal(isTrialExempt({ email: "student@gmail.com", provider: "google" }), false);
  assert.equal(isTrialExempt(null), false);
});

test("trial consent and unlock rules gate unconsented accounts while unlocking owner and active trials", () => {
  assert.equal(requiresTrialConsent("new"), true);
  assert.equal(requiresTrialConsent("google_required"), true);
  assert.equal(requiresTrialConsent("exempt"), false);
  assert.equal(requiresTrialConsent("active"), false);
  assert.equal(requiresTrialConsent("off"), false);

  assert.equal(isTrialUnlocked("new"), false);
  assert.equal(isTrialUnlocked("google_required"), false);
  assert.equal(isTrialUnlocked("expired"), false);
  assert.equal(isTrialUnlocked("ended"), false);
  assert.equal(isTrialUnlocked("exempt"), true);
  assert.equal(isTrialUnlocked("active"), true);
  assert.equal(isTrialUnlocked("off"), true);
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

test("autoProvision creates and saves key automatically when one eligible project exists", async (t) => {
  const deleted: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit = {}) => {
    if (url.includes("projects:search")) {
      return Response.json({
        projects: [
          { name: "projects/111", projectId: "billed-project" },
          { name: "projects/222", projectId: "free-gemini-project" },
        ],
      });
    }
    if (url.includes("/projects/111/billingInfo")) return Response.json({ billingEnabled: true });
    if (url.includes("/projects/222/billingInfo")) return Response.json({ billingEnabled: false });
    if (url.includes("/services/")) return Response.json({ state: "ENABLED" });
    if (init.method === "POST") {
      assert.ok(url.includes("projects/222/locations/global/keys"));
      return Response.json({
        done: true,
        response: { name: "projects/222/locations/global/keys/auto-key", keyString: "AIzaAutoKey" },
      });
    }
    if (init.method === "DELETE") {
      deleted.push(url);
      return Response.json({});
    }
    assert.equal(new Headers(init.headers).get("x-goog-api-key"), "AIzaAutoKey");
    return Response.json({ name: "models/gemini-flash-latest" }, { status: 200 });
  });

  let storedKey = "";
  const res = await autoProvision("token", "gemini-flash-latest", async (key) => {
    storedKey = key;
    return true;
  });
  assert.equal(res.provisioned, true);
  assert.equal(res.project.id, "free-gemini-project");
  assert.equal(storedKey, "AIzaAutoKey");
  assert.equal(deleted.length, 0);
});

test("autoProvision returns candidate list when multiple eligible projects exist without creating a key", async (t) => {
  let created = false;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit = {}) => {
    if (url.includes("projects:search")) {
      return Response.json({
        projects: [
          { name: "projects/111", projectId: "free-a" },
          { name: "projects/222", projectId: "free-b" },
        ],
      });
    }
    if (url.includes("/billingInfo")) return Response.json({ billingEnabled: false });
    if (url.includes("/services/")) return Response.json({ state: "ENABLED" });
    if (init.method === "POST") created = true;
    return Response.json({});
  });

  const res = await autoProvision("token", "gemini-flash-latest", async () => true);
  assert.equal(res.provisioned, false);
  assert.equal(created, false);
  assert.equal(res.projects.length, 2);
});

test("autoProvision rolls back key when live Gemini verification fails", async (t) => {
  let rolledBack = false;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit = {}) => {
    if (url.includes("projects:search")) {
      return Response.json({ projects: [{ name: "projects/333", projectId: "single-project" }] });
    }
    if (url.includes("/billingInfo")) return Response.json({ billingEnabled: false });
    if (url.includes("/services/")) return Response.json({ state: "ENABLED" });
    if (init.method === "POST") {
      return Response.json({
        done: true,
        response: { name: "projects/333/locations/global/keys/bad-key", keyString: "AIzaBadKey" },
      });
    }
    if (init.method === "DELETE") {
      rolledBack = true;
      return Response.json({});
    }
    return Response.json({}, { status: 404 });
  });

  let saved = false;
  const res = await autoProvision("token", "gemini-flash-latest", async () => {
    saved = true;
    return true;
  });
  assert.equal(res.provisioned, false);
  assert.equal(saved, false);
  assert.equal(rolledBack, true);
});

test("eligible accepts proto3 billingInfo where billingEnabled is omitted for unbilled projects", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.includes("/billingInfo")) {
      return Response.json({ name: "projects/123/billingInfo", projectId: "free-proj" });
    }
    if (url.includes("/services/")) return Response.json({ state: "ENABLED" });
    return Response.json({});
  });
  assert.equal(await eligible("token", "123"), true);
});

test("autoProvision surfaces disabled Google Cloud API in CloudError", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        error: {
          code: 403,
          status: "PERMISSION_DENIED",
          message: "Cloud Resource Manager API has not been used in project 123 before or it is disabled.",
          details: [{ reason: "SERVICE_DISABLED", metadata: { service: "cloudresourcemanager.googleapis.com" } }],
        },
      },
      { status: 403 },
    ),
  );
  await assert.rejects(
    () => autoProvision("token", "gemini-flash-latest", async () => true),
    (err: unknown) =>
      err instanceof CloudError &&
      err.reason === "SERVICE_DISABLED" &&
      err.message.includes("Cloud Resource Manager API (cloudresourcemanager.googleapis.com)"),
  );
});
