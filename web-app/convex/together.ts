import { paper, periods, points } from "./challenges";
import type { GenericId } from "convex/values";
import { ConvexError, v } from "convex/values";
import { assertServer, mutation, query, type Read, type Write } from "./shared";

/** Shown to the student as it is. */
const stop = (message: string) => new ConvexError(message);
const who = { secret: v.string(), uid: v.string() };

const HOUR = 3_600_000;
const MAX_MEMBERS = 200;
const MAX_GROUPS = 40;
const MAX_PLAYERS = 60;
/** A class nobody ended does not stay "live" for ever. */
const LONGEST_CLASS = 4 * HOUR;
export const QUESTION_MS = 20_000;

type GroupId = GenericId<"groups">;

const person = (ctx: Read, uid: string) =>
  ctx.db
    .query("people")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .unique();
const nameOf = async (ctx: Read, uid: string) => (await person(ctx, uid))?.name ?? "Someone";
const membership = (ctx: Read, group: GroupId, uid: string) =>
  ctx.db
    .query("members")
    .withIndex("by_group", (q) => q.eq("group", group).eq("uid", uid))
    .unique();
const linkFrom = (ctx: Read, from: string, to: string) =>
  ctx.db
    .query("links")
    .withIndex("by_from", (q) => q.eq("from", from).eq("to", to))
    .unique();

/** The group and this student's place in it, or a refusal that does not say whether the group exists. */
async function enter(ctx: Read, id: string, uid: string, admin = false) {
  const group = ctx.db.normalizeId("groups", id);
  const row = group && (await membership(ctx, group, uid));
  const data = row && (await ctx.db.get(row.group));
  if (!row || !data) throw stop("You are not in this group.");
  if (admin && !row.admin) throw stop("Only an admin of this group can do that.");
  return { group: data, me: row };
}

const membersOf = (ctx: Read, group: GroupId) =>
  ctx.db
    .query("members")
    .withIndex("by_group", (q) => q.eq("group", group))
    .take(MAX_MEMBERS);
const childrenOf = (ctx: Read, group: GroupId) =>
  ctx.db
    .query("groups")
    .withIndex("by_parent", (q) => q.eq("parent", group))
    .collect();

async function classesOf(ctx: Read, group: GroupId, admin: boolean) {
  const now = Date.now();
  const rows = await ctx.db
    .query("classes")
    .withIndex("by_group", (q) =>
      q
        .eq("group", group)
        .eq("over", false)
        .gte("at", now - 24 * HOUR),
    )
    .take(50);
  return Promise.all(
    rows
      .filter((c) => !c.startedAt || now - c.startedAt < LONGEST_CLASS)
      .map(async (c) => ({
        id: c._id,
        group: c.group,
        subjectId: c.subjectId,
        title: c.title,
        at: c.at,
        live: c.startedAt !== null,
        teacher: await nameOf(ctx, c.uid),
        // Nobody can walk into a class before its teacher does.
        link: c.startedAt || admin ? c.link : "",
      })),
  );
}

/** Saves the name others see. Returns nothing the student did not send. */
export const hello = mutation({
  args: { ...who, name: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, name, code }) => {
    assertServer(secret);
    const row = await person(ctx, uid);
    if (row) {
      if (row.name !== name) await ctx.db.patch(row._id, { name });
    } else await ctx.db.insert("people", { uid, name, code });
  },
});

export const matchSubjects = mutation({
  args: { ...who, subjects: v.array(v.string()) },
  handler: async (ctx, { secret, uid, subjects }) => {
    assertServer(secret);
    const row = await person(ctx, uid);
    if (row) await ctx.db.patch(row._id, { subjects: [...new Set(subjects)] });
  },
});

export const home = query({
  args: who,
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    const me = await person(ctx, uid);
    const sent = await ctx.db
      .query("links")
      .withIndex("by_from", (q) => q.eq("from", uid))
      .take(300);
    const got = await ctx.db
      .query("links")
      .withIndex("by_to", (q) => q.eq("to", uid))
      .take(300);
    const label = async (other: string, friend = false) => {
      const p = await person(ctx, other);
      return {
        uid: other,
        name: p?.name ?? "Someone",
        shared: friend ? (p?.subjects ?? []).filter((s) => me?.subjects?.includes(s)) : [],
      };
    };
    const mine = await ctx.db
      .query("members")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .take(MAX_GROUPS * 2);
    const groups = [];
    const classes = [];
    for (const m of mine) {
      const g = await ctx.db.get(m.group);
      if (!g) continue;
      const last = await ctx.db
        .query("messages")
        .withIndex("by_group", (q) => q.eq("group", g._id))
        .order("desc")
        .first();
      groups.push({
        id: g._id,
        name: g.name,
        subjectId: g.subjectId ?? "",
        teacher: g.teacher ? await nameOf(ctx, g.teacher) : "",
        parent: g.parent,
        members: (await membersOf(ctx, g._id)).length,
        lastAt: last?._creationTime ?? g._creationTime,
      });
      for (const c of await classesOf(ctx, g._id, m.admin)) classes.push({ ...c, groupName: g.name });
    }
    return {
      code: me?.code ?? "",
      subjects: me?.subjects ?? [],
      friends: await Promise.all(
        [
          ...sent.filter((l) => l.state === "friends").map((l) => l.to),
          ...got.filter((l) => l.state === "friends").map((l) => l.from),
        ].map((other) => label(other, true)),
      ),
      asks: await Promise.all(got.filter((l) => l.state === "asked").map((l) => label(l.from))),
      waiting: await Promise.all(sent.filter((l) => l.state === "asked").map((l) => label(l.to))),
      groups: groups.sort((a, b) => b.lastAt - a.lastAt),
      classes: classes.sort((a, b) => Number(b.live) - Number(a.live) || a.at - b.at),
    };
  },
});

export const askFriend = mutation({
  args: { ...who, code: v.string() },
  handler: async (ctx, { secret, uid, code }) => {
    assertServer(secret);
    const other = await ctx.db
      .query("people")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (!other) throw stop("That code does not match anyone. Check it with your friend.");
    if (other.uid === uid) throw stop("That is your own code. Send it to a friend instead.");
    const mine = await linkFrom(ctx, uid, other.uid);
    const theirs = await linkFrom(ctx, other.uid, uid);
    // Someone who was blocked is not told so: it looks like an unanswered request.
    if (theirs?.state === "blocked") return { name: other.name, friends: false };
    if (mine?.state === "friends" || theirs?.state === "friends") return { name: other.name, friends: true };
    if (theirs) {
      await ctx.db.patch(theirs._id, { state: "friends" });
      if (mine) await ctx.db.delete(mine._id);
      return { name: other.name, friends: true };
    }
    if (!mine) await ctx.db.insert("links", { from: uid, to: other.uid, state: "asked" });
    else await ctx.db.patch(mine._id, { state: "asked" });
    return { name: other.name, friends: false };
  },
});

export const answerFriend = mutation({
  args: { ...who, other: v.string(), answer: v.union(v.literal("yes"), v.literal("remove"), v.literal("block")) },
  handler: async (ctx, { secret, uid, other, answer }) => {
    assertServer(secret);
    const theirs = await linkFrom(ctx, other, uid);
    const mine = await linkFrom(ctx, uid, other);
    if (answer === "yes") {
      if (theirs?.state !== "asked") throw stop("That request is no longer there.");
      return void (await ctx.db.patch(theirs._id, { state: "friends" }));
    }
    if (theirs && theirs.state !== "blocked") await ctx.db.delete(theirs._id);
    if (mine) await ctx.db.delete(mine._id);
    if (answer === "block") await ctx.db.insert("links", { from: uid, to: other, state: "blocked" });
  },
});

export const makeGroup = mutation({
  args: {
    ...who,
    subjectId: v.optional(v.string()),
    teacher: v.optional(v.boolean()),
    name: v.string(),
    code: v.string(),
    parent: v.union(v.string(), v.null()),
    people: v.array(v.string()),
  },
  handler: async (ctx, { secret, uid, name, code, parent, people, subjectId, teacher }) => {
    assertServer(secret);
    const mine = await ctx.db
      .query("members")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .take(MAX_GROUPS);
    if (mine.length >= MAX_GROUPS) throw stop("You are in a lot of groups already. Leave one first.");
    let parentId: GroupId | null = null;
    if (parent) {
      const { group } = await enter(ctx, parent, uid, true);
      if (group.parent) throw stop("A sub-group cannot have its own sub-groups.");
      if ((await childrenOf(ctx, group._id)).length >= 30) throw stop("This group has as many sub-groups as it can hold.");
      parentId = group._id;
      subjectId = group.subjectId;
    }
    const id = await ctx.db.insert("groups", {
      name,
      code,
      parent: parentId,
      subjectId,
      teacher: teacher && !parentId ? uid : undefined,
    });
    await ctx.db.insert("members", { group: id, uid, admin: true });
    // Only people who are already in the main group can be put in a sub-group.
    for (const p of new Set(people)) {
      if (parentId && p !== uid && (await membership(ctx, parentId, p)))
        await ctx.db.insert("members", { group: id, uid: p, admin: false });
    }
    return id;
  },
});

/** Admins choose who is in a sub-group. */
export const putInSubgroup = mutation({
  args: { ...who, group: v.string(), person: v.string() },
  handler: async (ctx, { secret, uid, group: id, person: p }) => {
    assertServer(secret);
    const { group } = await enter(ctx, id, uid, true);
    if (!group.parent || !(await membership(ctx, group.parent, p))) throw stop("They need to be in the main group first.");
    if (!(await membership(ctx, group._id, p))) await ctx.db.insert("members", { group: group._id, uid: p, admin: false });
  },
});

export const rotateCode = mutation({
  args: { ...who, group: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, group, code }) => {
    assertServer(secret);
    const { group: g } = await enter(ctx, group, uid, true);
    if (g.parent) throw stop("Use the main group code.");
    await ctx.db.patch(g._id, { code });
  },
});

export const joinGroup = mutation({
  args: { ...who, code: v.string(), parentRole: v.optional(v.boolean()) },
  handler: async (ctx, { secret, uid, code, parentRole }) => {
    assertServer(secret);
    const seat = await ctx.db
      .query("enrolments")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (seat && (seat.uid || Date.now() - seat._creationTime > 7 * 24 * HOUR))
      throw stop("This registration code has expired or was used.");
    const g = seat
      ? await ctx.db.get(seat.group)
      : await ctx.db
          .query("groups")
          .withIndex("by_code", (q) => q.eq("code", code))
          .unique();
    if (!g || g.parent || (seat && !g.teacher)) throw stop("That code does not match a group. Ask for a new one.");
    if (seat) {
      if (await membership(ctx, g._id, uid)) throw stop("You already belong to this class.");
      await ctx.db.patch(seat._id, { uid });
    }
    if (!(await membership(ctx, g._id, uid))) {
      const mine = await ctx.db
        .query("members")
        .withIndex("by_uid", (q) => q.eq("uid", uid))
        .take(MAX_GROUPS);
      if (mine.length >= MAX_GROUPS) throw stop("Leave a group before joining another.");
      if ((await membersOf(ctx, g._id)).length >= MAX_MEMBERS) throw stop("This group is full.");
      await ctx.db.insert("members", { group: g._id, uid, admin: false, parentRole: seat ? false : parentRole });
    }
    return g._id;
  },
});

async function erase(ctx: Write, id: GroupId) {
  for (const table of ["messages", "classes", "enrolments", "tasks", "returns", "scripts"] as const) {
    for (const row of await ctx.db
      .query(table)
      .withIndex("by_group", (q) => q.eq("group", id))
      .take(2000))
      await ctx.db.delete(row._id);
  }
  await ctx.db.delete(id);
}

/** Takes someone out, and never leaves a group without an admin. */
async function takeOut(ctx: Write, group: GroupId, uid: string) {
  const row = await membership(ctx, group, uid);
  if (!row) return;
  for (const seat of await ctx.db
    .query("enrolments")
    .withIndex("by_group", (q) => q.eq("group", group))
    .take(MAX_MEMBERS))
    if (seat.uid === uid) await ctx.db.delete(seat._id);
  await ctx.db.delete(row._id);
  const left = await membersOf(ctx, group);
  if (!left.length) return erase(ctx, group);
  if (!left.some((m) => m.admin)) {
    const next = left.reduce((a, b) => (a._creationTime < b._creationTime ? a : b));
    await ctx.db.patch(next._id, { admin: true });
  }
}

/** Leaving, or being removed by an admin. A removed person cannot come back with the old code. */
export const leave = mutation({
  args: { ...who, group: v.string(), person: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, group: id, person: p, code }) => {
    assertServer(secret);
    const removing = p !== uid;
    const { group } = await enter(ctx, id, uid, removing);
    if (group.teacher === p) {
      if (removing) throw stop("Only the teacher can leave their own class.");
      await ctx.db.patch(group._id, { teacher: undefined, code });
    }
    if (removing && !group.parent) await ctx.db.patch(group._id, { code });
    for (const child of await childrenOf(ctx, group._id)) await takeOut(ctx, child._id, p);
    await takeOut(ctx, group._id, p);
  },
});

export const makeAdmin = mutation({
  args: { ...who, group: v.string(), person: v.string() },
  handler: async (ctx, { secret, uid, group: id, person: p }) => {
    assertServer(secret);
    const { group } = await enter(ctx, id, uid, true);
    const row = await membership(ctx, group._id, p);
    if (row) await ctx.db.patch(row._id, { admin: true });
  },
});

export const group = query({
  args: { ...who, group: v.string() },
  handler: async (ctx, { secret, uid, group: id }) => {
    assertServer(secret);
    const { group: g, me } = await enter(ctx, id, uid);
    const names = new Map<string, string>();
    const name = async (u: string) => {
      if (!names.has(u)) names.set(u, await nameOf(ctx, u));
      return names.get(u)!;
    };
    const blocked = new Set(
      (
        await ctx.db
          .query("links")
          .withIndex("by_from", (q) => q.eq("from", uid))
          .take(300)
      ).flatMap((l) => (l.state === "blocked" ? [l.to] : [])),
    );
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_board", (q) => q.eq("group", g._id).eq("board", undefined))
      .order("desc")
      .take(80);
    const subs = [];
    for (const c of await childrenOf(ctx, g._id))
      if (await membership(ctx, c._id, uid)) subs.push({ id: c._id, name: c.name });
    const parent = g.parent && (await ctx.db.get(g.parent));
    const people = async (gid: GroupId) =>
      Promise.all(
        (await membersOf(ctx, gid)).map(async (m) => ({
          uid: m.uid,
          name: await name(m.uid),
          admin: m.admin,
          parentRole: m.parentRole ?? false,
        })),
      );
    const members = await people(g._id);
    return {
      id: g._id,
      name: g.name,
      code: g.parent || !me.admin ? "" : g.code,
      subjectId: g.subjectId ?? "",
      teacher: g.teacher ?? "",
      admin: me.admin,
      parent: parent && { id: parent._id, name: parent.name },
      subs,
      members,
      /** For an admin of a sub-group: who could still be added. */
      others: g.parent && me.admin ? (await people(g.parent)).filter((p) => !members.some((m) => m.uid === p.uid)) : [],
      classes: await classesOf(ctx, g._id, me.admin),
      messages: await Promise.all(
        messages
          .filter((m) => !blocked.has(m.uid) && !m.reports.includes(uid))
          .reverse()
          .map(async (m) => ({
            id: m._id,
            uid: m.uid,
            name: await name(m.uid),
            text: m.text,
            at: m._creationTime,
            reported: me.admin && m.reports.length > 0,
          })),
      ),
    };
  },
});

export const say = mutation({
  args: { ...who, group: v.string(), text: v.string() },
  handler: async (ctx, { secret, uid, group: id, text }) => {
    assertServer(secret);
    const { group: g } = await enter(ctx, id, uid);
    await ctx.db.insert("messages", { group: g._id, uid, text, reports: [] });
  },
});

/** The writer or an admin removes a message. Anyone else reports it: it goes from their view and the admins see a mark. */
export const dropMessage = mutation({
  args: { ...who, message: v.string() },
  handler: async (ctx, { secret, uid, message }) => {
    assertServer(secret);
    const id = ctx.db.normalizeId("messages", message);
    const row = id && (await ctx.db.get(id));
    if (!row) return;
    const { me } = await enter(ctx, row.group, uid);
    if (row.uid === uid || me.admin) {
      if (row.board && !row.thread) {
        for (const reply of await threadRows(ctx, row.group, row._id)) await ctx.db.delete(reply._id);
      }
      await ctx.db.delete(row._id);
    } else if (!row.reports.includes(uid)) await ctx.db.patch(row._id, { reports: [...row.reports, uid] });
  },
});

export const makeClass = mutation({
  args: { ...who, group: v.string(), subjectId: v.string(), title: v.string(), at: v.number(), link: v.string() },
  handler: async (ctx, { secret, uid, group: id, ...c }) => {
    assertServer(secret);
    const { group: g } = await enter(ctx, id, uid, true);
    await ctx.db.insert("classes", { ...c, group: g._id, uid, startedAt: null, over: false });
  },
});

export const moveClass = mutation({
  args: { ...who, id: v.string(), to: v.union(v.literal("live"), v.literal("over")) },
  handler: async (ctx, { secret, uid, id, to }) => {
    assertServer(secret);
    const cid = ctx.db.normalizeId("classes", id);
    const row = cid && (await ctx.db.get(cid));
    if (!row) throw stop("That class is no longer there.");
    await enter(ctx, row.group, uid, true);
    if (to === "over") await ctx.db.patch(row._id, { over: true });
    else if (!row.startedAt) await ctx.db.patch(row._id, { startedAt: Date.now() });
  },
});

interface Ask {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

const quizByCode = async (ctx: Read, code: string) => {
  const rows = await ctx.db
    .query("quizzes")
    .withIndex("by_code", (q) => q.eq("code", code))
    .order("desc")
    .take(1);
  const quiz = rows[0];
  if (!quiz || Date.now() - quiz._creationTime > 6 * HOUR) throw stop("There is no live quiz with that code.");
  return quiz;
};
const playersOf = (ctx: Read, quiz: GenericId<"quizzes">) =>
  ctx.db
    .query("players")
    .withIndex("by_quiz", (q) => q.eq("quiz", quiz))
    .take(MAX_PLAYERS);

export const makeQuiz = mutation({
  args: { ...who, name: v.string(), code: v.string(), title: v.string(), questions: v.string() },
  handler: async (ctx, { secret, uid, name, code, title, questions }) => {
    assertServer(secret);
    const quiz = await ctx.db.insert("quizzes", { code, host: uid, title, questions, turn: -1, since: 0, over: false });
    await ctx.db.insert("players", { quiz, uid, name, score: 0, turn: -1, chosen: -1, gained: 0 });
  },
});

export const joinQuiz = mutation({
  args: { ...who, name: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, name, code }) => {
    assertServer(secret);
    const quiz = await quizByCode(ctx, code);
    const players = await playersOf(ctx, quiz._id);
    if (players.some((p) => p.uid === uid)) return;
    if (quiz.over) throw stop("This quiz has finished.");
    if (players.length >= MAX_PLAYERS) throw stop("This quiz is full.");
    await ctx.db.insert("players", { quiz: quiz._id, uid, name, score: 0, turn: -1, chosen: -1, gained: 0 });
  },
});

export const quiz = query({
  args: { ...who, code: v.string() },
  handler: async (ctx, { secret, uid, code }) => {
    assertServer(secret);
    const q = await quizByCode(ctx, code);
    const players = await playersOf(ctx, q._id);
    const me = players.find((p) => p.uid === uid);
    const questions = JSON.parse(q.questions) as Ask[];
    const left = Math.max(0, q.since + QUESTION_MS - Date.now());
    const answered = players.filter((p) => p.turn === q.turn).length;
    const ask = me && !q.over && q.turn >= 0 ? questions[q.turn] : null;
    const shown = q.over || q.turn < 0 ? false : left === 0 || answered === players.length;
    return {
      title: q.title,
      host: q.host === uid,
      in: Boolean(me),
      over: q.over,
      turn: q.turn,
      total: questions.length,
      left,
      answered,
      shown,
      ask: ask && {
        prompt: ask.prompt,
        options: ask.options,
        ...(shown ? { answer: ask.answer, explanation: ask.explanation } : {}),
      },
      chosen: me && me.turn === q.turn ? me.chosen : null,
      gained: shown && me && me.turn === q.turn ? me.gained : 0,
      players: me
        ? players
            // A score that moves before the answer is shown would give the answer away.
            .map((p) => ({
              name: p.name,
              me: p.uid === uid,
              score: p.score - (!shown && !q.over && p.turn === q.turn ? p.gained : 0),
            }))
            .sort((a, b) => b.score - a.score)
        : [],
    };
  },
});

export const answerQuiz = mutation({
  args: { ...who, code: v.string(), turn: v.number(), chosen: v.number() },
  handler: async (ctx, { secret, uid, code, turn, chosen }) => {
    assertServer(secret);
    const q = await quizByCode(ctx, code);
    const me = await ctx.db
      .query("players")
      .withIndex("by_quiz", (x) => x.eq("quiz", q._id).eq("uid", uid))
      .unique();
    const late = Date.now() - q.since;
    if (!me || q.over || turn !== q.turn || turn < 0 || me.turn === turn || late > QUESTION_MS) return;
    const right = (JSON.parse(q.questions) as Ask[])[turn].answer === chosen;
    const gained = right ? 500 + Math.round(500 * (1 - late / QUESTION_MS)) : 0;
    await ctx.db.patch(me._id, { turn, chosen, gained, score: me.score + gained });
  },
});

export const nextQuestion = mutation({
  args: { ...who, code: v.string(), turn: v.number() },
  handler: async (ctx, { secret, uid, code, turn }) => {
    assertServer(secret);
    const q = await quizByCode(ctx, code);
    if (q.host !== uid) throw stop("Only the person who started the quiz can do that.");
    // A second tap on the same button must not skip a question.
    if (q.over || q.turn !== turn) return;
    if (turn + 1 >= (JSON.parse(q.questions) as Ask[]).length) await ctx.db.patch(q._id, { over: true });
    else await ctx.db.patch(q._id, { turn: turn + 1, since: Date.now() });
  },
});

const threadRows = (ctx: Read, group: GroupId, thread: GenericId<"messages">) =>
  ctx.db
    .query("messages")
    .withIndex("by_board", (q) => q.eq("group", group).eq("board", true).eq("thread", thread))
    .take(30);

export const publish = mutation({
  args: {
    ...who,
    group: v.string(),
    kind: v.union(v.literal("question"), v.literal("note"), v.literal("resource"), v.literal("answer")),
    thread: v.string(),
    title: v.string(),
    text: v.string(),
  },
  handler: async (ctx, { secret, uid, group, kind, thread, title, text }) => {
    assertServer(secret);
    const { group: g } = await enter(ctx, group, uid);
    const root = kind === "answer" ? ctx.db.normalizeId("messages", thread) : null;
    if (kind === "answer") {
      const post = root && (await ctx.db.get(root));
      if (!root || !post?.board || post.group !== g._id || post.thread) throw stop("That discussion is unavailable.");
      if ((await threadRows(ctx, g._id, root)).length >= 30) throw stop("Start a new discussion after 30 replies.");
    }
    return ctx.db.insert("messages", {
      uid,
      group: g._id,
      board: true,
      thread: root ?? undefined,
      title,
      text,
      kind,
      reports: [],
    });
  },
});

export const board = query({
  args: { ...who, group: v.string() },
  handler: async (ctx, { secret, uid, group }) => {
    assertServer(secret);
    const { group: g, me } = await enter(ctx, group, uid);
    const blocked = new Set(
      (
        await ctx.db
          .query("links")
          .withIndex("by_from", (q) => q.eq("from", uid))
          .take(300)
      )
        .filter((l) => l.state === "blocked")
        .map((l) => l.to),
    );
    const names = new Map<string, string>();
    type Row = Awaited<ReturnType<typeof threadRows>>[number];
    const visible = (m: Row) => !blocked.has(m.uid) && !m.reports.includes(uid);
    const show = async (m: Row) => {
      if (!names.has(m.uid)) names.set(m.uid, await nameOf(ctx, m.uid));
      return {
        id: m._id,
        name: names.get(m.uid)!,
        mine: m.uid === uid,
        teacher: g.teacher === m.uid,
        reported: me.admin && m.reports.length > 0,
        at: m._creationTime,
        text: m.text,
      };
    };
    const roots = await ctx.db
      .query("messages")
      .withIndex("by_board", (q) => q.eq("group", g._id).eq("board", true).eq("thread", undefined))
      .order("desc")
      .take(30);
    const result = [];
    for (const post of roots.filter(visible)) {
      const replies = (await threadRows(ctx, g._id, post._id)).filter(visible);
      result.push({
        ...(await show(post)),
        title: post.title,
        kind: post.kind,
        replies: await Promise.all(replies.map(show)),
      });
    }
    return result;
  },
});

async function classroom(ctx: Read, id: string, uid: string, owner = false) {
  const { group, me } = await enter(ctx, id, uid);
  if (!group.teacher || (owner && group.teacher !== uid)) throw stop("Only the classroom teacher can do that.");
  return { group, me, teacher: group.teacher === uid };
}

export const enrol = mutation({
  args: { ...who, group: v.string(), label: v.string(), code: v.string(), cancel: v.string() },
  handler: async (ctx, { secret, uid, group, label, code, cancel }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    const seats = await ctx.db
      .query("enrolments")
      .withIndex("by_group", (q) => q.eq("group", g._id))
      .take(MAX_MEMBERS);
    if (cancel) {
      const seat = seats.find((s) => s._id === cancel && !s.uid);
      if (seat) await ctx.db.delete(seat._id);
      return;
    }
    if (!label || seats.length >= MAX_MEMBERS) throw stop("Enter a student label or remove unused registrations.");
    await ctx.db.insert("enrolments", { group: g._id, label, code });
  },
});

export const setTask = mutation({
  args: {
    ...who,
    group: v.string(),
    kind: v.union(v.literal("material"), v.literal("homework"), v.literal("quiz")),
    title: v.string(),
    body: v.string(),
    due: v.number(),
    questions: v.array(v.object({ prompt: v.string(), options: v.array(v.string()), answer: v.number() })),
  },
  handler: async (ctx, { secret, uid, group, ...item }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    if (item.due && item.due <= Date.now()) throw stop("Choose a future deadline.");
    if (item.kind === "quiz" && !item.questions.length) throw stop("Add a question.");
    return ctx.db.insert("tasks", { group: g._id, ...item });
  },
});

export const coursework = query({
  args: { ...who, group: v.string() },
  handler: async (ctx, { secret, uid, group }) => {
    assertServer(secret);
    const { group: g, teacher, me } = await classroom(ctx, group, uid);
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_group", (q) => q.eq("group", g._id))
      .order("desc")
      .take(40);
    const seats = teacher
      ? await ctx.db
          .query("enrolments")
          .withIndex("by_group", (q) => q.eq("group", g._id))
          .take(MAX_MEMBERS)
      : [];
    const students = teacher ? (await membersOf(ctx, g._id)).filter((m) => m.uid !== uid && !m.parentRole) : [];
    const roster = await Promise.all(
      students.map(async (m) => ({
        uid: m.uid,
        name: await nameOf(ctx, m.uid),
        label: seats.find((s) => s.uid === m.uid)?.label ?? "",
        joined: m._creationTime,
      })),
    );
    const items = [];
    for (const task of tasks) {
      const rows =
        task.kind === "material" || me.parentRole
          ? []
          : teacher
            ? await ctx.db
                .query("returns")
                .withIndex("by_task", (q) => q.eq("task", task._id))
                .take(MAX_MEMBERS)
            : await ctx.db
                .query("returns")
                .withIndex("by_task", (q) => q.eq("task", task._id).eq("uid", uid))
                .take(1);
      const own = !teacher && rows[0] ? await ctx.db.get(rows[0].script) : null;
      items.push({
        id: task._id,
        title: task.title,
        body: task.body,
        due: task.due,
        kind: task.kind,
        questions: task.questions.map(({ prompt, options }) => ({ prompt, options })),
        results: rows
          .filter((r) => !teacher || roster.some((s) => s.uid === r.uid))
          .map((r) => ({
            id: r._id,
            uid: r.uid,
            score: r.score ?? null,
            feedback: own?.feedback ?? "",
            response: own?.response ?? "",
            at: r._creationTime,
          })),
      });
    }
    return {
      teacher,
      parent: !!me.parentRole,
      roster,
      items,
      pending: seats
        .filter((s) => !s.uid)
        .map((s) => ({ id: s._id, label: s.label, code: s.code, expires: s._creationTime + 7 * 24 * HOUR })),
    };
  },
});

export const handIn = mutation({
  args: { ...who, group: v.string(), task: v.string(), response: v.string(), answers: v.array(v.number()) },
  handler: async (ctx, { secret, uid, group, task, response, answers }) => {
    assertServer(secret);
    const { group: g, teacher, me } = await classroom(ctx, group, uid);
    const id = ctx.db.normalizeId("tasks", task),
      item = id && (await ctx.db.get(id));
    if (teacher || me.parentRole || !item || item.group !== g._id || item.kind === "material")
      throw stop("This task is unavailable.");
    if (item.due && Date.now() > item.due) throw stop("The deadline has passed.");
    if (
      await ctx.db
        .query("returns")
        .withIndex("by_task", (q) => q.eq("task", item._id).eq("uid", uid))
        .first()
    )
      throw stop("Already submitted.");
    const quiz = item.kind === "quiz";
    if (
      quiz
        ? answers.length !== item.questions.length || answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3)
        : !response.trim()
    )
      throw stop("Complete all questions first.");
    const score = quiz
      ? Math.round((100 * item.questions.filter((q, i) => q.answer === answers[i]).length) / item.questions.length)
      : undefined;
    const script = await ctx.db.insert("scripts", {
      group: g._id,
      response: quiz ? answers.map((a, i) => i + 1 + ". " + item.questions[i].options[a]).join("\n") : response,
    });
    await ctx.db.insert("returns", { group: g._id, uid, task: item._id, script, score });
  },
});

export const review = query({
  args: { ...who, group: v.string(), submission: v.string() },
  handler: async (ctx, { secret, uid, group, submission }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    const id = ctx.db.normalizeId("returns", submission),
      row = id && (await ctx.db.get(id));
    if (!row || row.group !== g._id || !(await membership(ctx, g._id, row.uid))) throw stop("No submission found.");
    return ctx.db.get(row.script);
  },
});

export const markWork = mutation({
  args: { ...who, group: v.string(), submission: v.string(), score: v.number(), feedback: v.string() },
  handler: async (ctx, { secret, uid, group, submission, score, feedback }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    const id = ctx.db.normalizeId("returns", submission),
      row = id && (await ctx.db.get(id));
    if (
      !row ||
      row.group !== g._id ||
      (await ctx.db.get(row.task))?.kind !== "homework" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 100
    )
      throw stop("Choose a mark between 0 and 100.");
    await ctx.db.patch(row._id, { score });
    await ctx.db.patch(row.script, { feedback });
  },
});

const competitor = (ctx: Read, uid: string) =>
  ctx.db
    .query("competitors")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .unique();
const standing = (ctx: Read, uid: string, period: string) =>
  ctx.db
    .query("standings")
    .withIndex("by_user", (q) => q.eq("uid", uid).eq("period", period))
    .unique();

async function schoolDelta(ctx: Write, period: string, school: string, xp: number, players: number) {
  if (!school) return;
  const row = await ctx.db
    .query("schoolScores")
    .withIndex("by_school", (q) => q.eq("period", period).eq("school", school))
    .unique();
  if (!row) await ctx.db.insert("schoolScores", { period, school, xp, players });
  else if (row.players + players === 0) await ctx.db.delete(row._id);
  else await ctx.db.patch(row._id, { xp: row.xp + xp, players: row.players + players });
}

async function updateScores(ctx: Write, uid: string) {
  const profile = await competitor(ctx, uid);
  const { week, month } = periods(Date.now());
  for (const period of [week, month]) {
    const previous = await standing(ctx, uid, period);
    if (previous) {
      await schoolDelta(ctx, period, previous.school, -previous.xp, -1);
      await ctx.db.delete(previous._id);
    }
    if (!profile?.visible) continue;
    const rows =
      period === week
        ? await ctx.db
            .query("runs")
            .withIndex("by_week", (q) => q.eq("week", week).eq("uid", uid))
            .take(2)
        : await ctx.db
            .query("runs")
            .withIndex("by_month", (q) => q.eq("month", month).eq("uid", uid))
            .take(12);
    if (!rows.length) continue;
    const { school, region, alias, icon } = profile;
    const maths = rows.reduce((s, r) => s + (r.subject === "maths" ? r.xp : 0), 0);
    const xp = rows.reduce((s, r) => s + r.xp, 0);
    await ctx.db.insert("standings", { uid, period, school, region, alias, icon, xp, maths, science: xp - maths });
    await schoolDelta(ctx, period, school, xp, 1);
  }
}

export const contestSettings = mutation({
  args: { ...who, school: v.string(), region: v.string(), visible: v.boolean(), alias: v.string(), icon: v.number() },
  handler: async (ctx, { secret, uid, school, region, visible, alias, icon }) => {
    assertServer(secret);
    const old = await competitor(ctx, uid);
    if (old) await ctx.db.patch(old._id, { visible, school, region, icon });
    else await ctx.db.insert("competitors", { uid, school, region, alias, icon, visible });
    await updateScores(ctx, uid);
  },
});

const track = v.union(v.literal("maths"), v.literal("science"));
export const compete = mutation({
  args: { ...who, week: v.string(), subject: track, answers: v.array(v.number()), attempt: v.number() },
  handler: async (ctx, { secret, uid, week, subject, answers, attempt }) => {
    assertServer(secret);
    const now = periods(Date.now());
    if (week !== now.week) throw stop("A new challenge has started. Refresh to begin.");
    const questions = paper(week, subject);
    if (answers.length !== questions.length || answers.some((n) => !Number.isInteger(n) || n < 0 || n > 3))
      throw stop("Answer all five questions.");
    const previous = await ctx.db
      .query("runs")
      .withIndex("by_week", (q) => q.eq("week", week).eq("uid", uid).eq("subject", subject))
      .unique();
    if ((previous?.tries ?? 0) !== attempt || attempt >= 2) throw stop("This round has already been scored.");
    const score = questions.filter((q, i) => q.answer === answers[i]).length;
    const best = Math.max(previous?.best ?? 0, score),
      first = previous?.first ?? score;
    const run = {
      uid,
      week,
      month: previous?.month ?? now.month,
      subject,
      first,
      best,
      tries: attempt + 1,
      xp: points(first, best),
    };
    if (previous) await ctx.db.replace(previous._id, run);
    else await ctx.db.insert("runs", run);
    await updateScores(ctx, uid);
    return score;
  },
});

export const arena = query({
  args: { ...who, monthly: v.boolean(), scope: v.string(), group: v.string(), subject: track },
  handler: async (ctx, { secret, uid, monthly, scope, group, subject }) => {
    assertServer(secret);
    const { week, month } = periods(Date.now()),
      period = monthly ? month : week;
    const profile = await competitor(ctx, uid);
    const runs = await ctx.db
      .query("runs")
      .withIndex("by_week", (q) => q.eq("week", week).eq("uid", uid))
      .take(2);
    const run = runs.find((r) => r.subject === subject);
    const questions = paper(week, subject).map(({ prompt, options, answer }) => ({
      prompt,
      options,
      answer: run?.tries === 2 ? answer : null,
    }));
    const score = await standing(ctx, uid, period);
    let rows;
    if (scope === "class") {
      const { group: g } = await enter(ctx, group, uid);
      const classmates = await Promise.all((await membersOf(ctx, g._id)).map((m) => standing(ctx, m.uid, period)));
      rows = classmates.flatMap((r) => (r ? [r] : [])).sort((a, b) => b.xp - a.xp);
    } else if (scope === "school")
      rows =
        profile?.visible && profile.school
          ? await ctx.db
              .query("standings")
              .withIndex("by_school", (q) => q.eq("period", period).eq("school", profile.school))
              .order("desc")
              .take(50)
          : [];
    else if (scope === "region")
      rows =
        profile?.visible && profile.region
          ? await ctx.db
              .query("standings")
              .withIndex("by_region", (q) => q.eq("period", period).eq("region", profile.region))
              .order("desc")
              .take(50)
          : [];
    else
      rows = await ctx.db
        .query("standings")
        .withIndex("by_xp", (q) => q.eq("period", period))
        .order("desc")
        .take(50);
    const schools = await ctx.db
      .query("schoolScores")
      .withIndex("by_xp", (q) => q.eq("period", period))
      .order("desc")
      .take(50);
    const maths = await ctx.db
      .query("standings")
      .withIndex("by_maths", (q) => q.eq("period", period))
      .order("desc")
      .take(4);
    const science = await ctx.db
      .query("standings")
      .withIndex("by_science", (q) => q.eq("period", period))
      .order("desc")
      .take(4);
    function leaders(rows: typeof maths, key: "maths" | "science") {
      if (!rows[0]?.[key]) return "";
      const tied = rows.filter((row) => row[key] === rows[0][key]);
      return (
        tied
          .slice(0, 3)
          .map((row) => row.alias)
          .join(" · ") + (tied.length > 3 ? " and others" : "")
      );
    }
    return {
      week,
      month,
      questions,
      enabled: !!profile?.visible,
      alias: profile?.alias ?? "",
      school: profile?.school ?? "",
      region: profile?.region ?? "",
      xp: score?.xp ?? 0,
      runs: runs.map(({ subject, first, best, tries, xp }) => ({ subject, first, best, tries, xp })),
      leaders: rows.map((r) => ({ alias: r.alias, icon: r.icon, xp: r.xp, me: r.uid === uid })),
      schools: schools.map(({ school, xp, players }) => ({ school, xp, players })),
      champions: [leaders(maths, "maths"), leaders(science, "science")],
    };
  },
});
