import { type Earned, onlyEarned, readLook, writeLook } from "../src/lib/avatar";
import { type Track, TRACK_IDS } from "../src/lib/tracks";
import { paper, periods, points, usualScore, weeksInRow } from "./challenges";
import type { GenericId } from "convex/values";
import { v } from "convex/values";
import {
  childrenOf,
  classroom,
  enter,
  type GroupId,
  HOUR,
  MAX_MEMBERS,
  linkFrom,
  membership,
  membersOf,
  nameOf,
  person,
  schoolOf,
  stop,
  takeOut,
  who,
} from "./common";
import { assertServer, mutation, query, type Read, type Write } from "./shared";

const MAX_GROUPS = 40;
const MAX_PLAYERS = 60;
/** A class nobody ended does not stay "live" for ever. */
const LONGEST_CLASS = 4 * HOUR;
export const QUESTION_MS = 20_000;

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

const VALID_ROLES = new Set(["student", "teacher", "parent", "other"] as const);
type RoleVal = "student" | "teacher" | "parent" | "other";
type AgeBandVal = "under13" | "teen" | "adult";

function toAgeBand(age: number | undefined): AgeBandVal | undefined {
  if (typeof age !== "number" || !Number.isInteger(age) || age < 1 || age > 100) return undefined;
  return age >= 18 ? "adult" : age >= 13 ? "teen" : "under13";
}

async function effectiveRoleOf(ctx: Read, uid: string): Promise<RoleVal | null> {
  const me = await person(ctx, uid);
  if (me?.role) return me.role;
  const row = await ctx.db
    .query("records")
    .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", "profile:me"))
    .first();
  if (!row || row.deleted) return null;
  try {
    const parsed = JSON.parse(row.data) as { role?: unknown };
    if (typeof parsed.role === "string" && VALID_ROLES.has(parsed.role as RoleVal)) return parsed.role as RoleVal;
  } catch {}
  return null;
}

/** Saves the name others see and locks role/ageBand on first setup. Returns nothing the student did not send. */
export const hello = mutation({
  args: {
    ...who,
    name: v.string(),
    code: v.string(),
    avatar: v.optional(v.string()),
    role: v.optional(v.union(v.literal("student"), v.literal("teacher"), v.literal("parent"), v.literal("other"))),
    age: v.optional(v.number()),
  },
  handler: async (ctx, { secret, uid, name, code, avatar, role, age }) => {
    assertServer(secret);
    const row = await person(ctx, uid);
    const face = avatar && avatar !== row?.avatar ? writeLook(onlyEarned(readLook(avatar, uid), await earned(ctx, uid))) : row?.avatar;
    const incomingBand = toAgeBand(age);
    if (row) {
      const patch: Partial<{ name: string; avatar: string | undefined; role: RoleVal; ageBand: AgeBandVal }> = {};
      if (row.name !== name) patch.name = name;
      if (row.avatar !== face) patch.avatar = face;
      if (!row.role && role) patch.role = role;
      if (incomingBand) {
        if (!row.ageBand) patch.ageBand = incomingBand;
        else if (row.ageBand !== "adult" && incomingBand === "adult") patch.ageBand = "adult";
        else if (row.ageBand === "under13" && incomingBand === "teen") patch.ageBand = "teen";
      }
      if (Object.keys(patch).length) await ctx.db.patch(row._id, patch);
    } else {
      await ctx.db.insert("people", {
        uid,
        name,
        code,
        avatar: face,
        ...(role ? { role } : {}),
        ...(incomingBand ? { ageBand: incomingBand } : {}),
      });
    }
    if (face && face !== row?.avatar) {
      const c = await competitor(ctx, uid);
      if (c) {
        await ctx.db.patch(c._id, { avatar: face });
        const { week, month } = periods(Date.now());
        for (const period of [week, month]) {
          const s = await standing(ctx, uid, period);
          if (s) await ctx.db.patch(s._id, { avatar: face });
        }
      }
    }
    return face ?? "";
  },
});

/** Counted from saved work, up to the most any part of an avatar asks for. */
async function earned(ctx: Read, uid: string): Promise<Earned> {
  const attempts = await ctx.db
    .query("records")
    .withIndex("by_uid_key", (q) => q.eq("uid", uid).gte("key", "attempt:").lt("key", "attempt;"))
    .take(400);
  const runs = await ctx.db
    .query("runs")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .take(20);
  return { answers: attempts.filter((a) => !a.deleted).length, challenges: runs.length };
}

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
        unread:friend&&[...sent,...got].some(l=>l.unreadFor===uid&&(l.unreadUntil??0)>Date.now()&&(l.from===other||l.to===other)),
        handle:p?.handle??"",
        name: p?.name ?? "Someone",
        avatar: p?.avatar ?? "",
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
        mine: g.teacher === uid,
        school: g.teacher ? await schoolOf(ctx, g.teacher) : "",
        parent: g.parent,
        members: (await membersOf(ctx, g._id)).length,
        lastAt: last?._creationTime ?? g._creationTime,
      });
      for (const c of await classesOf(ctx, g._id, m.admin)) classes.push({ ...c, groupName: g.name });
    }
    return {
      handle:me?.handle??"",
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
    let other = null;
    if (code.startsWith("@")) {
      const holders = await ctx.db
        .query("people")
        .withIndex("by_handle", (q) => q.eq("handle", code.slice(1).toLowerCase()))
        .collect();
      holders.sort((a, b) => (a.handleClaimedAt ?? a._creationTime) - (b.handleClaimedAt ?? b._creationTime) || a._id.localeCompare(b._id));
      other = holders[0] ?? null;
    } else {
      other = await ctx.db
        .query("people")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique();
    }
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
    if (teacher) {
      const role = await effectiveRoleOf(ctx, uid);
      if (role && role !== "teacher") {
        throw stop("Only teacher accounts can create a teacher classroom.");
      }
    }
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
    if (row?.parentRole && group.teacher) throw stop("A parent cannot run a class.");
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
        (await membersOf(ctx, gid)).map(async (m) => {
          const p = await person(ctx, m.uid);
          names.set(m.uid, p?.name ?? "Someone");
          return {
            uid: m.uid,
            name: p?.name ?? "Someone",
            avatar: p?.avatar ?? "",
            admin: m.admin,
            parentRole: m.parentRole ?? false,
          };
        }),
      );
    const members = await people(g._id);
    return {
      id: g._id,
      name: g.name,
      code: g.parent || !me.admin ? "" : g.code,
      subjectId: g.subjectId ?? "",
      teacher: g.teacher ?? "",
      school: g.teacher ? await schoolOf(ctx, g.teacher) : "",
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

function parseAndShuffleQuizQuestions(raw: string): Ask[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw stop("Invalid quiz questions.");
  }
  if (!Array.isArray(parsed) || parsed.length < 3 || parsed.length > 10) {
    throw stop("A live quiz needs between 3 and 10 questions.");
  }
  return parsed.map((item) => {
    const q = item as Partial<Ask>;
    if (
      !q ||
      typeof q.prompt !== "string" ||
      !q.prompt.trim() ||
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      q.options.length > 4 ||
      q.options.some((o) => typeof o !== "string" || !o.trim()) ||
      typeof q.answer !== "number" ||
      !Number.isInteger(q.answer) ||
      q.answer < 0 ||
      q.answer >= q.options.length
    ) {
      throw stop("Invalid quiz question format.");
    }
    const order = q.options.map((text, idx) => ({ text, correct: idx === q.answer }));
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return {
      prompt: q.prompt,
      options: order.map((o) => o.text),
      answer: order.findIndex((o) => o.correct),
      explanation: typeof q.explanation === "string" ? q.explanation : "",
    };
  });
}

export const makeQuiz = mutation({
  args: { ...who, name: v.string(), code: v.string(), title: v.string(), questions: v.string() },
  handler: async (ctx, { secret, uid, code, title, questions }) => {
    assertServer(secret);
    const cleaned = parseAndShuffleQuizQuestions(questions);
    // The host supplies the questions and controls pacing, so the host moderates without competing for points.
    await ctx.db.insert("quizzes", {
      code,
      host: uid,
      title,
      questions: JSON.stringify(cleaned),
      turn: -1,
      since: 0,
      over: false,
    });
  },
});

export const joinQuiz = mutation({
  args: { ...who, name: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, name, code }) => {
    assertServer(secret);
    const quiz = await quizByCode(ctx, code);
    if (quiz.host === uid) throw stop("The quiz host runs the round and cannot join as a competing player.");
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
    const isHost = q.host === uid;
    const canView = Boolean(me) || isHost;
    const questions = JSON.parse(q.questions) as Ask[];
    const left = Math.max(0, q.since + QUESTION_MS - Date.now());
    const answered = players.filter((p) => p.turn === q.turn).length;
    const ask = canView && !q.over && q.turn >= 0 ? questions[q.turn] : null;
    const shown = q.over || q.turn < 0 ? false : left === 0 || (players.length > 0 && answered === players.length);
    return {
      title: q.title,
      host: isHost,
      in: canView,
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
      chosen: isHost ? -1 : me && me.turn === q.turn ? me.chosen : null,
      gained: shown && me && me.turn === q.turn ? me.gained : 0,
      players: canView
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
    if (q.host === uid) throw stop("The quiz host cannot submit scored answers.");
    const me = await ctx.db
      .query("players")
      .withIndex("by_quiz", (x) => x.eq("quiz", q._id).eq("uid", uid))
      .unique();
    const late = Math.max(0, Date.now() - q.since);
    if (!me || q.over || turn !== q.turn || turn < 0 || me.turn === turn || late > QUESTION_MS) return;
    const ask = (JSON.parse(q.questions) as Ask[])[turn];
    if (!ask || !Number.isInteger(chosen) || chosen < 0 || chosen >= ask.options.length) return;
    const right = ask.answer === chosen;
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
    const players = await playersOf(ctx, q._id);
    if (turn === -1 && players.length === 0) {
      throw stop("Wait for at least one player to join before starting.");
    }
    if (turn >= 0) {
      const left = Math.max(0, q.since + QUESTION_MS - Date.now());
      const answered = players.filter((p) => p.turn === q.turn).length;
      if (left > 0 && answered < players.length) {
        throw stop("Wait until everyone answers or the timer ends.");
      }
    }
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
    const names = new Map<string, { name: string; avatar: string }>();
    type Row = Awaited<ReturnType<typeof threadRows>>[number];
    const visible = (m: Row) => !blocked.has(m.uid) && !m.reports.includes(uid);
    const show = async (m: Row) => {
      if (!names.has(m.uid)) {
        const p = await person(ctx, m.uid);
        names.set(m.uid, { name: p?.name ?? "Someone", avatar: p?.avatar ?? "" });
      }
      return {
        id: m._id,
        uid: m.uid,
        ...names.get(m.uid)!,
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

/** An original file already in this class, or nothing. */
async function attached(ctx: Read, group: GroupId, id = "") {
  const fid = id ? ctx.db.normalizeId("files", id) : null;
  const row = fid && (await ctx.db.get(fid));
  if (id && row?.group !== group) throw stop("That file is no longer in this class.");
  return row?._id;
}
const taskFields = {
  title: v.string(),
  body: v.string(),
  due: v.number(),
  topic: v.optional(v.string()),
  file: v.optional(v.string()),
};

export const setTask = mutation({
  args: {
    ...who,
    ...taskFields,
    group: v.string(),
    kind: v.union(v.literal("material"), v.literal("homework"), v.literal("quiz")),
    questions: v.array(v.object({ prompt: v.string(), options: v.array(v.string()), answer: v.number() })),
  },
  handler: async (ctx, { secret, uid, group, file, topic, ...item }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    if (item.due && item.due <= Date.now()) throw stop("Choose a future deadline.");
    if (item.kind === "quiz" && !item.questions.length) throw stop("Add a question.");
    if (item.kind !== "quiz" && !item.body && !file) throw stop("Add material or instructions.");
    return ctx.db.insert("tasks", {
      group: g._id,
      ...item,
      topic: topic || undefined,
      file: await attached(ctx, g._id, file),
    });
  },
});

async function ownTask(ctx: Read, group: string, uid: string, task: string) {
  const { group: g } = await classroom(ctx, group, uid, true);
  const id = ctx.db.normalizeId("tasks", task);
  const row = id && (await ctx.db.get(id));
  if (!row || row.group !== g._id) throw stop("That work is no longer there.");
  return row;
}

/** The words, topic, file and deadline can change. Quiz questions cannot, because marks depend on them. */
export const editTask = mutation({
  args: { ...who, ...taskFields, group: v.string(), task: v.string() },
  handler: async (ctx, { secret, uid, group, task, file, topic, ...item }) => {
    assertServer(secret);
    const row = await ownTask(ctx, group, uid, task);
    if (item.due && item.due !== row.due && item.due <= Date.now()) throw stop("Choose a future deadline.");
    if (row.kind !== "quiz" && !item.body && !file) throw stop("Add material or instructions.");
    await ctx.db.patch(row._id, { ...item, topic: topic || undefined, file: await attached(ctx, row.group, file) });
  },
});

export const dropTask = mutation({
  args: { ...who, group: v.string(), task: v.string() },
  handler: async (ctx, { secret, uid, group, task }) => {
    assertServer(secret);
    const row = await ownTask(ctx, group, uid, task);
    for (const r of await ctx.db
      .query("returns")
      .withIndex("by_task", (q) => q.eq("task", row._id))
      .collect()) {
      await ctx.db.delete(r.script);
      await ctx.db.delete(r._id);
    }
    await ctx.db.delete(row._id);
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
      students.map(async (m) => {
        const p = await person(ctx, m.uid);
        return {
          uid: m.uid,
          name: p?.name ?? "Someone",
          avatar: p?.avatar ?? "",
          label: seats.find((s) => s.uid === m.uid)?.label ?? "",
          joined: m._creationTime,
        };
      }),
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
      const file = task.file && (await ctx.db.get(task.file));
      // Students see the answers once nobody can hand in any more.
      const reveal = teacher || (!me.parentRole && !!task.due && Date.now() > task.due);
      items.push({
        id: task._id,
        title: task.title,
        body: task.body,
        due: task.due,
        kind: task.kind,
        topic: task.topic ?? "",
        at: task._creationTime,
        file: file ? { id: file._id, name: file.name, kind: file.kind, size: file.size } : null,
        questions: task.questions.map(({ prompt, options, answer }) =>
          reveal ? { prompt, options, answer } : { prompt, options },
        ),
        results: rows
          .filter((r) => !teacher || roster.some((s) => s.uid === r.uid))
          .map((r) => ({
            id: r._id,
            uid: r.uid,
            score: r.score ?? null,
            answers: r.answers ?? [],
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
    await ctx.db.insert("returns", { group: g._id, uid, task: item._id, script, score, answers: quiz ? answers : undefined });
  },
});

/** Someone's work, for the class teacher only, and only while they are in the class. */
async function handedIn(ctx: Read, group: string, uid: string, submission: string) {
  const { group: g } = await classroom(ctx, group, uid, true);
  const id = ctx.db.normalizeId("returns", submission);
  const row = id && (await ctx.db.get(id));
  if (!row || row.group !== g._id || !(await membership(ctx, g._id, row.uid))) throw stop("No submission found.");
  return row;
}

export const review = query({
  args: { ...who, group: v.string(), submission: v.string() },
  handler: async (ctx, { secret, uid, group, submission }) => {
    assertServer(secret);
    return ctx.db.get((await handedIn(ctx, group, uid, submission)).script);
  },
});

/** What the teacher wrote to one student, by piece of work, for a report. */
export const feedbackFor = query({
  args: { ...who, group: v.string(), person: v.string() },
  handler: async (ctx, { secret, uid, group, person: p }) => {
    assertServer(secret);
    const { group: g } = await classroom(ctx, group, uid, true);
    if (!(await membership(ctx, g._id, p))) throw stop("They are no longer in this class.");
    const out: Record<string, string> = {};
    for (const r of await ctx.db
      .query("returns")
      .withIndex("by_student", (q) => q.eq("group", g._id).eq("uid", p))
      .order("desc")
      .take(60)) {
      const script = await ctx.db.get(r.script);
      if (script?.feedback) out[r.task] = script.feedback;
    }
    return out;
  },
});

/** A quiz is marked by the server, so its score stays and only the feedback is the teacher's. */
export const markWork = mutation({
  args: { ...who, group: v.string(), submission: v.string(), score: v.number(), feedback: v.string() },
  handler: async (ctx, { secret, uid, group, submission, score, feedback }) => {
    assertServer(secret);
    const row = await handedIn(ctx, group, uid, submission);
    if ((await ctx.db.get(row.task))?.kind === "homework") {
      if (!Number.isInteger(score) || score < 0 || score > 100) throw stop("Choose a mark between 0 and 100.");
      await ctx.db.patch(row._id, { score });
    }
    await ctx.db.patch(row.script, { feedback });
  },
});

/** Hands work back so the student can do it again. */
export const reopen = mutation({
  args: { ...who, group: v.string(), submission: v.string() },
  handler: async (ctx, { secret, uid, group, submission }) => {
    assertServer(secret);
    const row = await handedIn(ctx, group, uid, submission);
    await ctx.db.delete(row.script);
    await ctx.db.delete(row._id);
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

export async function schoolDelta(ctx: Write, period: string, school: string, xp: number, players: number) {
  if (!school) return;
  const row = await ctx.db
    .query("schoolScores")
    .withIndex("by_school", (q) => q.eq("period", period).eq("school", school))
    .unique();
  if (!row) await ctx.db.insert("schoolScores", { period, school, xp, players });
  else if (row.players + players === 0) await ctx.db.delete(row._id);
  else await ctx.db.patch(row._id, { xp: row.xp + xp, players: row.players + players });
}

export async function updateScores(ctx: Write, uid: string) {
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
            .take(10)
        : await ctx.db
            .query("runs")
            .withIndex("by_month", (q) => q.eq("month", month).eq("uid", uid))
            .take(60);
    if (!rows.length) continue;
    const { school, region, alias, icon, avatar } = profile;
    const by = Object.fromEntries(
      TRACK_IDS.map((t) => [t, rows.reduce((s, r) => s + (r.subject === t ? r.xp : 0), 0)]),
    ) as Record<Track, number>;
    const xp = rows.reduce((s, r) => s + r.xp, 0);
    await ctx.db.insert("standings", { uid, period, school, region, alias, icon, avatar, xp, ...by });
    await schoolDelta(ctx, period, school, xp, 1);
  }
}

export const contestSettings = mutation({
  args: { ...who, school: v.string(), region: v.string(), visible: v.boolean(), alias: v.string(), icon: v.number() },
  handler: async (ctx, { secret, uid, school, region, visible, alias, icon }) => {
    assertServer(secret);
    const old = await competitor(ctx, uid);
    const avatar = (await person(ctx, uid))?.avatar;
    if (old) await ctx.db.patch(old._id, { visible, school, region, icon, avatar });
    else await ctx.db.insert("competitors", { uid, school, region, alias, icon, visible, avatar });
    await updateScores(ctx, uid);
  },
});

const track = v.union(
  v.literal("maths"),
  v.literal("science"),
  v.literal("english"),
  v.literal("social"),
  v.literal("computing"),
  v.literal("technical"),
);
const runsOf = (ctx: Read, uid: string) =>
  ctx.db
    .query("runs")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .order("desc")
    .take(120);
export const compete = mutation({
  args: { ...who, week: v.string(), subject: track, answers: v.array(v.number()), attempt: v.number() },
  handler: async (ctx, { secret, uid, week, subject, answers, attempt }) => {
    assertServer(secret);
    const now = periods(Date.now());
    if (week !== now.week) throw stop("A new challenge has started. Refresh to begin.");
    const questions = paper(week, subject);
    // -1 represents an unanswered slot on timed or anti-cheat auto-submit and always scores 0.
    if (answers.length !== questions.length || answers.some((n) => !Number.isInteger(n) || n < -1 || n > 3))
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
      xp: points(first, best, usualScore(await runsOf(ctx, uid), subject, week)),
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
    const all = await runsOf(ctx, uid);
    const runs = all.filter((r) => r.week === week);
    const run = runs.find((r) => r.subject === subject);
    const over = run?.tries === 2;
    const questions = paper(week, subject).map(({ prompt, options, answer, why }) => ({
      prompt,
      options,
      answer: over ? answer : null,
      why: over ? why : "",
    }));
    const past = new Map<string, number>();
    for (const r of all) past.set(r.week, (past.get(r.week) ?? 0) + r.xp);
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
    const top = (t: Track) =>
      ctx.db
        .query("standings")
        .withIndex(`by_${t}`, (q) => q.eq("period", period))
        .order("desc")
        .take(4);
    const champions = await Promise.all(
      TRACK_IDS.map(async (t) => {
        const best = await top(t);
        const most = best[0]?.[t];
        if (!most) return { subject: t, alias: "", avatar: "", xp: 0 };
        const tied = best.filter((r) => r[t] === most);
        const alias = tied.slice(0, 3).map((r) => r.alias).join(" · ") + (tied.length > 3 ? " and others" : "");
        return { subject: t, alias, avatar: tied[0].avatar ?? "", xp: most };
      }),
    );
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
      leaders: rows.map((r) => ({ alias: r.alias, avatar: r.avatar ?? "", xp: r.xp, me: r.uid === uid })),
      schools: schools.map(({ school, xp, players }) => ({ school, xp, players })),
      champions,
      finished: all.length,
      streak: weeksInRow([...past.keys()], week),
      record: Math.max(0, ...past.values()),
      usual: usualScore(all, subject, week),
      weeks: [...past].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-8).map(([w, xp]) => ({ week: w, xp })),
    };
  },
});
