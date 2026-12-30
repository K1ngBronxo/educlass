import assert from "node:assert/strict";
import { test } from "node:test";
import type { NextRequest } from "next/server";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { tsImport } from "tsx/esm/api";
import schema from "../convex/schema.ts";
import { assertSameOrigin, getClientIp } from "../src/lib/auth-server.ts";

const load = (path: string) => tsImport(path, import.meta.url);
const secret = "local-test-only-security-hardening-secret";
process.env.BACKEND_SECRET = secret;

function mockReq(opts: { url?: string; headers?: Record<string, string> } = {}): NextRequest {
  const url = new URL(opts.url ?? "https://educlass.app/api/account");
  const headers = new Headers(opts.headers ?? {});
  return {
    headers,
    nextUrl: url,
    url: url.toString(),
  } as unknown as NextRequest;
}

async function createHub() {
  const t = convexTest(schema, {
    "./_generated/api.js": async () => ({}),
    "./together.ts": () => load("../convex/together.ts"),
    "./campus.ts": () => load("../convex/campus.ts"),
    "./connect.ts": () => load("../convex/connect.ts"),
    "./files.ts": () => load("../convex/files.ts"),
    "./schools.ts": () => load("../convex/schools.ts"),
    "./family.ts": () => load("../convex/family.ts"),
    "./account.ts": () => load("../convex/account.ts"),
    "./backend.ts": () => load("../convex/backend.ts"),
  });
  const fn = (key: string) => {
    const [file, name] = key.includes(".") ? key.split(".") : ["together", key];
    return anyApi[file][name];
  };
  return {
    t,
    mutate: (uid: string, key: string, args: Record<string, unknown> = {}) =>
      t.mutation(fn(key), { uid, secret, ...args }),
    query: (uid: string, key: string, args: Record<string, unknown> = {}) =>
      t.query(fn(key), { uid, secret, ...args }),
  };
}

test("getClientIp ignores spoofed leftmost X-Forwarded-For and prefers trusted proxy headers", () => {
  // Prefers x-vercel-forwarded-for over x-real-ip and x-forwarded-for
  assert.equal(
    getClientIp(
      mockReq({
        headers: {
          "x-forwarded-for": "1.1.1.1, 2.2.2.2",
          "x-real-ip": "198.51.100.10",
          "x-vercel-forwarded-for": "203.0.113.42",
        },
      }),
    ),
    "203.0.113.42",
  );

  // Prefers x-real-ip over x-forwarded-for when x-vercel-forwarded-for is absent
  assert.equal(
    getClientIp(
      mockReq({
        headers: {
          "x-forwarded-for": "10.0.0.1, 198.51.100.77",
          "x-real-ip": "198.51.100.11",
        },
      }),
    ),
    "198.51.100.11",
  );

  // Falls back to rightmost non-empty hop in x-forwarded-for (never client-controlled leftmost)
  assert.equal(
    getClientIp(
      mockReq({
        headers: {
          "x-forwarded-for": "127.0.0.1, 192.0.2.5, 198.51.100.88, ",
        },
      }),
    ),
    "198.51.100.88",
  );

  // Returns "unknown" when no proxy IP headers exist
  assert.equal(getClientIp(mockReq()), "unknown");
});

test("assertSameOrigin enforces CSRF protection via Origin, Referer, and Sec-Fetch-Site", () => {
  const prevSite = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://study.educlass.app";
  try {
    // Matching request origin
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { origin: "https://educlass.app" },
        }),
      ),
      true,
    );

    // Matching NEXT_PUBLIC_SITE_URL even behind internal proxy host
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "http://localhost:3000/api/account",
          headers: { origin: "https://study.educlass.app" },
        }),
      ),
      true,
    );

    // Cross-origin attacker blocked (including lookalike prefix)
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { origin: "https://evil.example" },
        }),
      ),
      false,
    );
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { origin: "https://educlass.app.evil.example" },
        }),
      ),
      false,
    );

    // Opaque "null" origin blocked
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { origin: "null" },
        }),
      ),
      false,
    );

    // Origin header takes precedence over spoofed Referer
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: {
            origin: "https://evil.example",
            referer: "https://educlass.app/app/settings",
          },
        }),
      ),
      false,
    );

    // Referer fallback when Origin is absent
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/files",
          headers: { referer: "https://educlass.app/app/together" },
        }),
      ),
      true,
    );
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/files",
          headers: { referer: "https://attacker.test/phish" },
        }),
      ),
      false,
    );

    // Missing Origin and Referer rejected unless Sec-Fetch-Site is same-origin
    assert.equal(assertSameOrigin(mockReq({ url: "https://educlass.app/api/account" })), false);
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { "sec-fetch-site": "cross-site" },
        }),
      ),
      false,
    );
    assert.equal(
      assertSameOrigin(
        mockReq({
          url: "https://educlass.app/api/account",
          headers: { "sec-fetch-site": "same-origin" },
        }),
      ),
      true,
    );
  } finally {
    if (prevSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevSite;
  }
});

test("duplicate @username resolution: oldest keeps handle, later duplicate must change while non-duplicates stay locked", async () => {
  const h = await createHub();

  // Seed legacy duplicate handles directly (oldest claimed at t=1000, later duplicate at t=5000)
  await h.t.run(async (ctx) => {
    await ctx.db.insert("people", {
      uid: "oldest",
      name: "Ama",
      code: "F-OLDEST11",
      handle: "kwame_study",
      handleClaimedAt: 1000,
    });
    await ctx.db.insert("people", {
      uid: "later",
      name: "Kofi",
      code: "F-LATER222",
      handle: "kwame_study",
      handleClaimedAt: 5000,
    });
  });

  // Oldest holder keeps @kwame_study and is NOT required to change
  const oldestStatus = await h.query("oldest", "connect.myTag", { owner: false });
  assert.equal(oldestStatus.handle, "kwame_study");
  assert.equal(oldestStatus.required, false);
  assert.equal(oldestStatus.duplicate, false);

  // Non-duplicate holder stays locked and cannot rename to a different handle
  await assert.rejects(h.mutate("oldest", "connect.claimTag", { handle: "@ama_renamed" }));

  // Later duplicate gets required: true, duplicate: true
  const laterStatus = await h.query("later", "connect.myTag", { owner: false });
  assert.equal(laterStatus.handle, "kwame_study");
  assert.equal(laterStatus.required, true);
  assert.equal(laterStatus.duplicate, true);

  // Later duplicate cannot re-claim the already taken handle, but CAN change to a fresh unique handle
  await assert.rejects(h.mutate("later", "connect.claimTag", { handle: "@kwame_study" }));
  const claimed = await h.mutate("later", "connect.claimTag", { handle: "@kofi_unique" });
  assert.equal(claimed, "kofi_unique");

  // Once resolved, later user is no longer flagged and is now locked to the new handle
  const afterStatus = await h.query("later", "connect.myTag", { owner: false });
  assert.equal(afterStatus.required, false);
  assert.equal(afterStatus.duplicate, false);
  await assert.rejects(h.mutate("later", "connect.claimTag", { handle: "@kofi_other" }));
});

test("server-side role lock prevents student escalation via makeGroup, schools, and backend.push", async () => {
  const h = await createHub();

  // Set up a verified school owned by a real teacher
  await h.mutate("real_teacher", "hello", { name: "Teacher", code: "F-TEACH111", role: "teacher", age: 30 });
  await h.mutate("real_teacher", "schools.askSchool", {
    name: "Accra Academy",
    region: "Greater Accra",
    post: "Head",
    proof: "letter",
    code: "S-ACCRA1",
  });
  const pendingSchools = await h.query("owner", "schools.schoolDesk", { owner: true });
  await h.mutate("owner", "schools.decideSchool", { owner: true, school: pendingSchools[0].id, yes: true });

  // Student signs up and locks role="student"
  await h.mutate("stu", "hello", { name: "Student", code: "F-STUD1111", role: "student", age: 16 });

  // Student cannot create a teacher classroom
  await assert.rejects(
    h.mutate("stu", "makeGroup", {
      code: "G-FAKE1111",
      name: "Fake Class",
      teacher: true,
      parent: null,
      people: [],
    }),
  );

  // Student cannot register a school or join a school staff desk
  await assert.rejects(
    h.mutate("stu", "schools.askSchool", {
      name: "Fake SHS",
      region: "Ashanti",
      post: "Head",
      proof: "none",
      code: "S-FAKE11",
    }),
  );
  await assert.rejects(h.mutate("stu", "schools.joinSchool", { code: "S-ACCRA1" }));

  // Student cannot escalate role to "teacher" via backend.push
  await h.mutate("stu", "backend.push", {
    changes: [
      {
        key: "profile:me",
        data: JSON.stringify({ role: "teacher", age: 16, name: "Student" }),
        updatedAt: 100,
        deleted: false,
      },
    ],
  });

  // Verify synced record was forced back to "student" and teacher actions remain blocked
  const pulled = await h.query("stu", "backend.pull", { since: 0, cursor: null });
  const profileRec = pulled.records.find((r: { key: string }) => r.key === "profile:me");
  assert.equal(JSON.parse(profileRec.data).role, "student");
  await assert.rejects(
    h.mutate("stu", "makeGroup", {
      code: "G-FAKE2222",
      name: "Still Blocked",
      teacher: true,
      parent: null,
      people: [],
    }),
  );
});

test("monotonic ageBand prevents an adult from downgrading to teen to bypass study chat isolation", async () => {
  const h = await createHub();

  await h.mutate("teen", "hello", { name: "Teen", code: "F-TEEN1111", role: "student", age: 15 });
  await h.mutate("adult", "hello", { name: "Adult", code: "F-ADULT111", role: "student", age: 22 });

  await h.mutate("teen", "backend.push", {
    changes: [{ key: "profile:me", data: JSON.stringify({ role: "student", age: 15 }), updatedAt: 1, deleted: false }],
  });
  await h.mutate("adult", "backend.push", {
    changes: [{ key: "profile:me", data: JSON.stringify({ role: "student", age: 22 }), updatedAt: 1, deleted: false }],
  });

  // Make them accepted friends
  await h.mutate("adult", "askFriend", { code: "F-TEEN1111" });
  await h.mutate("teen", "answerFriend", { other: "adult", answer: "yes" });

  // Cross-age chat is blocked initially
  await assert.rejects(
    h.mutate("adult", "connect.sendDirect", { other: "teen", subject: "maths", text: "Hi there" }),
  );

  // Adult tries to downgrade their age to 15 via backend.push
  await h.mutate("adult", "backend.push", {
    changes: [{ key: "profile:me", data: JSON.stringify({ role: "student", age: 15 }), updatedAt: 2, deleted: false }],
  });

  // Server ageBand stays "adult" and teen chat remains blocked
  const adultPerson = await h.t.run((ctx) =>
    ctx.db
      .query("people")
      .withIndex("by_uid", (q) => q.eq("uid", "adult"))
      .unique(),
  );
  assert.equal(adultPerson?.ageBand, "adult");
  await assert.rejects(
    h.mutate("adult", "connect.sendDirect", { other: "teen", subject: "maths", text: "Still blocked" }),
  );
});

test("account.erase scrubs trials.ciphertext while retaining the trials row to block free-trial resets", async () => {
  const h = await createHub();

  await h.mutate("trial_user", "hello", { name: "Learner", code: "F-TRIAL111" });
  await h.t.mutation(anyApi.backend.createAccount, {
    secret,
    email: "trial@example.com",
    uid: "trial_user",
    passwordHash: "hash",
  });

  // backend.changeTrial schedules a 7-day eraseTrial timer; unref & clear it after the test so node --test exits cleanly.
  const scheduledTimers: ReturnType<typeof setTimeout>[] = [];
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
    const handle = origSetTimeout(...args);
    if (handle && typeof handle.unref === "function") handle.unref();
    scheduledTimers.push(handle);
    return handle;
  }) as typeof setTimeout;

  try {
    // Claim initial 7-day trial
    const started = await h.mutate("trial_user", "backend.changeTrial", { ciphertext: "encrypted-gemini-key-v1" });
    assert.equal(started, true);
    assert.equal((await h.query("trial_user", "backend.trial"))?.ciphertext, "encrypted-gemini-key-v1");

    // Delete the account
    let turns = 0;
    while (!(await h.mutate("trial_user", "account.erase", { email: "trial@example.com", code: "G-NEXT1111" }))) {
      assert.ok(++turns < 20);
    }

    // Row is retained with ciphertext scrubbed to ""
    const trialRow = await h.t.run((ctx) =>
      ctx.db
        .query("trials")
        .withIndex("by_uid", (q) => q.eq("uid", "trial_user"))
        .unique(),
    );
    assert.ok(trialRow, "trials row must be preserved after account.erase");
    assert.equal(trialRow.ciphertext, "");

    // Recreating account / attempting to claim a second trial is rejected
    const secondClaim = await h.mutate("trial_user", "backend.changeTrial", { ciphertext: "encrypted-gemini-key-v2" });
    assert.equal(secondClaim, false);
    assert.equal((await h.query("trial_user", "backend.trial"))?.ciphertext, "");
  } finally {
    globalThis.setTimeout = origSetTimeout;
    for (const timer of scheduledTimers) clearTimeout(timer);
  }
});

test("file upload ownership prevents another user from hijacking or discarding an active uploadIntent blob", async () => {
  const h = await createHub();

  await h.mutate("alice", "hello", { name: "Alice", code: "F-ALICE111" });
  await h.mutate("eve", "hello", { name: "Eve", code: "F-EVE11111" });

  // Alice reserves an upload slot (creates an active uploadIntent) and stores a blob
  await h.mutate("alice", "files.slot", { group: "", size: 128, replace: "" });
  const storage = await h.t.run((ctx) =>
    (ctx as unknown as { storage: { store: (b: Blob) => Promise<string> } }).storage.store(
      new Blob(["alice-private-notes"]),
    ),
  );

  // Eve cannot inspect, claim, or discard Alice's active upload blob
  assert.equal(await h.query("eve", "files.arrived", { storage }), null);
  await assert.rejects(
    h.mutate("eve", "files.keep", {
      storage,
      group: "",
      name: "stolen.txt",
      kind: "txt",
      folder: "",
      replace: "",
    }),
  );
  await h.mutate("eve", "files.discard", { storage });

  // Storage blob is still intact and Alice can inspect and keep it cleanly
  const arrivedForAlice = await h.query("alice", "files.arrived", { storage });
  assert.ok(arrivedForAlice && arrivedForAlice.size > 0);
  const fileId = await h.mutate("alice", "files.keep", {
    storage,
    group: "",
    name: "notes.txt",
    kind: "txt",
    folder: "",
    replace: "",
  });
  assert.ok(fileId);
  assert.equal((await h.query("eve", "files.open", { id: fileId })), null);
  assert.equal((await h.query("alice", "files.open", { id: fileId }))?.name, "notes.txt");
});

test("live quiz anti-cheat: host moderates without scoring, cannot skip early, and answers stay hidden until shown", async () => {
  const h = await createHub();
  const questions = JSON.stringify([
    { prompt: "2 + 2?", options: ["3", "4", "5", "6"], answer: 1, explanation: "2 + 2 = 4" },
    { prompt: "3 * 3?", options: ["6", "9", "12", "15"], answer: 1, explanation: "3 * 3 = 9" },
    { prompt: "Capital of Ghana?", options: ["Kumasi", "Accra", "Tamale", "Takoradi"], answer: 1, explanation: "Accra" },
  ]);

  await h.mutate("host", "makeQuiz", { name: "Host", code: "123456", title: "Math Sprint", questions });

  // Host is in lobby as moderator (in: true, host: true) but NOT in competing players
  const lobbyHost = await h.query("host", "quiz", { code: "123456" });
  assert.equal(lobbyHost.host, true);
  assert.equal(lobbyHost.in, true);
  assert.equal(lobbyHost.players.length, 0);

  // Host cannot join as a competing player or start with 0 players
  await assert.rejects(h.mutate("host", "joinQuiz", { name: "Host", code: "123456" }));
  await assert.rejects(h.mutate("host", "nextQuestion", { code: "123456", turn: -1 }));

  // Two players join and host starts round 0
  await h.mutate("p1", "joinQuiz", { name: "Ama", code: "123456" });
  await h.mutate("p2", "joinQuiz", { name: "Kofi", code: "123456" });
  await h.mutate("host", "nextQuestion", { code: "123456", turn: -1 });

  // Host cannot submit scored answers
  await assert.rejects(h.mutate("host", "answerQuiz", { code: "123456", turn: 0, chosen: 0 }));

  // Before everyone answers, answer is hidden and host cannot skip early
  const activeP1 = await h.query("p1", "quiz", { code: "123456" });
  assert.equal(activeP1.shown, false);
  assert.equal(activeP1.ask?.answer, undefined);
  await assert.rejects(h.mutate("host", "nextQuestion", { code: "123456", turn: 0 }));

  // p1 answers -> still waiting on p2, score & answer remain masked
  const idxFour = activeP1.ask.options.indexOf("4");
  assert.ok(idxFour >= 0);
  await h.mutate("p1", "answerQuiz", { code: "123456", turn: 0, chosen: idxFour });
  const midP2 = await h.query("p2", "quiz", { code: "123456" });
  assert.equal(midP2.shown, false);
  assert.equal(midP2.ask?.answer, undefined);
  assert.equal(midP2.players.find((p: { name: string }) => p.name === "Ama")?.score, 0);

  // p2 answers -> round becomes shown, answer & scores reveal, host can advance
  await h.mutate("p2", "answerQuiz", { code: "123456", turn: 0, chosen: (idxFour + 1) % 4 });
  const shownP1 = await h.query("p1", "quiz", { code: "123456" });
  assert.equal(shownP1.shown, true);
  assert.equal(shownP1.ask?.answer, idxFour);
  assert.ok(shownP1.gained >= 500 && shownP1.gained <= 1000);
  await h.mutate("host", "nextQuestion", { code: "123456", turn: 0 });
  assert.equal((await h.query("p1", "quiz", { code: "123456" })).turn, 1);
});

test("weekly competitions auto-submit sentinel (-1) scores 0 and keeps answers hidden until round 2 finishes", async () => {
  const h = await createHub();
  const initial = await h.query("student_c", "arena", {
    scope: "world",
    subject: "maths",
    monthly: false,
    group: "",
  });
  assert.ok(initial.questions.every((q: { answer: number | null }) => q.answer === null));

  // Auto-submit with unanswered (-1) slots scores 0 points without leaking answers
  const score = await h.mutate("student_c", "compete", {
    week: initial.week,
    subject: "maths",
    attempt: 0,
    answers: [-1, -1, -1, -1, -1],
  });
  assert.equal(score, 0);

  const afterRound1 = await h.query("student_c", "arena", {
    scope: "world",
    subject: "maths",
    monthly: false,
    group: "",
  });
  assert.ok(afterRound1.questions.every((q: { answer: number | null }) => q.answer === null));
});
