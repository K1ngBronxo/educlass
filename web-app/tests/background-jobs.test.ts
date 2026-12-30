import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BackgroundJobStore,
  getSavedTabPath,
  loadPageDraft,
  savePageDraft,
  saveTabPath,
  tabRootForPath,
} from "../src/lib/session-saver.ts";

const backgroundJobs = new BackgroundJobStore();

function installMemorySessionStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => void store.clear(),
  };
  (globalThis as unknown as { window?: unknown; sessionStorage?: unknown }).window = globalThis;
  (globalThis as unknown as { sessionStorage?: unknown }).sessionStorage = mockStorage;
  return store;
}

test("tabRootForPath maps sub-routes cleanly to their owning navigation tab", () => {
  assert.equal(tabRootForPath("/app"), "/app");
  assert.equal(tabRootForPath("/app/tutor"), "/app/tutor");
  assert.equal(tabRootForPath("/app/library/book-123"), "/app/library");
  assert.equal(tabRootForPath("/app/studio/custom-quiz"), "/app/practice");
  assert.equal(tabRootForPath("/app/studio/exam"), "/app/practice");
  assert.equal(tabRootForPath("/app/quiz/123456"), "/app/practice");
  assert.equal(tabRootForPath("/app/together/grp-1"), "/app/together");
  assert.equal(tabRootForPath("/app/competitions"), "/app/together");
  assert.equal(tabRootForPath("/app/school"), "/app/together");
  assert.equal(tabRootForPath("/onboarding"), null);
});

test("saveTabPath and getSavedTabPath restore active sub-routes when switching tabs", () => {
  installMemorySessionStorage();
  saveTabPath("/app/studio/custom-quiz");
  saveTabPath("/app/library/mat_42");
  assert.equal(getSavedTabPath("/app/practice"), "/app/studio/custom-quiz");
  assert.equal(getSavedTabPath("/app/library"), "/app/library/mat_42");
  assert.equal(getSavedTabPath("/app/together"), "/app/together");
});

test("savePageDraft and loadPageDraft preserve form inputs across page unmounts", () => {
  installMemorySessionStorage();
  savePageDraft("custom-quiz-form", { subject: "physics", topic: "Electricity", durationMinutes: 15 });
  assert.deepEqual(loadPageDraft("custom-quiz-form"), { subject: "physics", topic: "Electricity", durationMinutes: 15 });
  savePageDraft("custom-quiz-form", null);
  assert.equal(loadPageDraft("custom-quiz-form"), null);
});

test("backgroundJobs keeps running and saves ready result even with zero active subscribers (unmounted page)", async () => {
  installMemorySessionStorage();
  backgroundJobs.clear("test-quiz");

  let resolveWork!: (v: { result: { sessionId: string } }) => void;
  const pending = backgroundJobs.run<{ sessionId: string }>({
    id: "test-quiz",
    label: "Building quiz…",
    readyLabel: "Quiz ready",
    href: "/app/studio/custom-quiz",
    work: () =>
      new Promise((res) => {
        resolveWork = res;
      }),
  });

  // Running immediately
  assert.equal(backgroundJobs.get("test-quiz")?.status, "running");

  // Simulate page unmount & completion while away
  resolveWork({ result: { sessionId: "sess_999" } });
  const result = await pending;

  assert.deepEqual(result, { sessionId: "sess_999" });
  const ready = backgroundJobs.get<{ sessionId: string }>("test-quiz");
  assert.equal(ready?.status, "ready");
  assert.equal(ready?.result?.sessionId, "sess_999");

  backgroundJobs.clear("test-quiz");
  assert.equal(backgroundJobs.get("test-quiz"), undefined);
});

test("backgroundJobs records errors cleanly and clears on dismiss", async () => {
  installMemorySessionStorage();
  backgroundJobs.clear("test-err");

  const res = await backgroundJobs.run({
    id: "test-err",
    label: "Working…",
    readyLabel: "Done",
    href: "/app/studio/exam",
    work: async () => {
      throw new Error("Network hiccup");
    },
  });

  assert.equal(res, null);
  assert.equal(backgroundJobs.get("test-err")?.status, "error");
  backgroundJobs.dismiss("test-err");
  assert.equal(backgroundJobs.get("test-err"), undefined);
});
