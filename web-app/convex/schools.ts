import type { GenericId } from "convex/values";
import { v } from "convex/values";
import { nameOf, person, stop, who } from "./common";
import { assertServer, mutation, query, type Read } from "./shared";

type SchoolId = GenericId<"schools">;
const staffRow = (ctx: Read, school: SchoolId, uid: string) =>
  ctx.db
    .query("staff")
    .withIndex("by_school", (q) => q.eq("school", school).eq("uid", uid))
    .unique();
const jobs = (ctx: Read, uid: string) =>
  ctx.db
    .query("staff")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .take(5);

async function asHead(ctx: Read, uid: string, id: string) {
  const sid = ctx.db.normalizeId("schools", id);
  const school = sid && (await ctx.db.get(sid));
  const me = sid && (await staffRow(ctx, sid, uid));
  if (!school || !me?.head || !me.approved || school.state !== "verified") throw stop("Only this school's administrator can do that.");
  return school;
}

async function requireTeacherRole(ctx: Read, uid: string) {
  const me = await person(ctx, uid);
  if (me?.role && me.role !== "teacher") {
    throw stop("Only teacher accounts can register or join a school staff desk.");
  }
  const row = await ctx.db
    .query("records")
    .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", "profile:me"))
    .first();
  if (row && !row.deleted) {
    try {
      const parsed = JSON.parse(row.data) as { role?: unknown };
      if (typeof parsed.role === "string" && parsed.role !== "teacher") {
        throw stop("Only teacher accounts can register or join a school staff desk.");
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("Only teacher accounts")) throw err;
    }
  }
}

/** Someone who runs a school asks for it to be set up. It means nothing to anyone else until it is checked. */
export const askSchool = mutation({
  args: { ...who, name: v.string(), region: v.string(), post: v.string(), proof: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, name, region, post, proof, code }) => {
    assertServer(secret);
    await requireTeacherRole(ctx, uid);
    if (!(await person(ctx, uid))) throw stop("Open Together once first, so your school knows your name.");
    if ((await jobs(ctx, uid)).length) throw stop("You already belong to a school. Leave it first.");
    const same = await ctx.db
      .query("schools")
      .withIndex("by_name", (q) => q.eq("name", name))
      .take(20);
    if (same.some((s) => s.state === "verified")) throw stop("This school is already set up. Ask its administrator for the staff code.");
    const school = await ctx.db.insert("schools", { name, region, code, state: "waiting", askedBy: uid, post, proof });
    await ctx.db.insert("staff", { school, uid, head: true, approved: true });
  },
});

export const joinSchool = mutation({
  args: { ...who, code: v.string() },
  handler: async (ctx, { secret, uid, code }) => {
    assertServer(secret);
    await requireTeacherRole(ctx, uid);
    const school = await ctx.db
      .query("schools")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (school?.state !== "verified") throw stop("That code does not match a school. Ask your administrator for a new one.");
    if ((await jobs(ctx, uid)).length) throw stop("You already belong to a school. Leave it first.");
    await ctx.db.insert("staff", { school: school._id, uid, head: false, approved: false });
    return school.name;
  },
});

export const mySchool = query({
  args: who,
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    const me = (await jobs(ctx, uid))[0];
    const school = me && (await ctx.db.get(me.school));
    if (!school) return null;
    const runs = me.head && me.approved && school.state === "verified";
    const rows = runs
      ? await ctx.db
          .query("staff")
          .withIndex("by_school", (q) => q.eq("school", school._id))
          .take(300)
      : [];
    return {
      id: school._id,
      name: school.name,
      region: school.region,
      state: school.state,
      head: me.head,
      approved: me.approved,
      code: runs ? school.code : "",
      staff: await Promise.all(
        rows.map(async (r) => {
          const p = await person(ctx, r.uid);
          return { uid: r.uid, name: p?.name ?? "Someone", avatar: p?.avatar ?? "", head: r.head, approved: r.approved, me: r.uid === uid };
        }),
      ),
    };
  },
});

export const answerStaff = mutation({
  args: { ...who, school: v.string(), person: v.string(), answer: v.union(v.literal("yes"), v.literal("head"), v.literal("remove")) },
  handler: async (ctx, { secret, uid, school: id, person: p, answer }) => {
    assertServer(secret);
    const school = await asHead(ctx, uid, id);
    const row = await staffRow(ctx, school._id, p);
    if (!row || p === uid) throw stop("They are no longer on your list.");
    if (answer === "remove") await ctx.db.delete(row._id);
    else await ctx.db.patch(row._id, { approved: true, head: answer === "head" || row.head });
  },
});

export const newStaffCode = mutation({
  args: { ...who, school: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, school, code }) => {
    assertServer(secret);
    await ctx.db.patch((await asHead(ctx, uid, school))._id, { code });
  },
});

export const leaveSchool = mutation({
  args: who,
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    for (const row of await jobs(ctx, uid)) {
      const school = await ctx.db.get(row.school);
      const heads = (
        await ctx.db
          .query("staff")
          .withIndex("by_school", (q) => q.eq("school", row.school))
          .take(300)
      ).filter((s) => s.head && s.approved && s.uid !== uid);
      if (row.head && school?.state === "verified" && !heads.length)
        throw stop("Make another teacher an administrator first, so your school is not left without one.");
      await ctx.db.delete(row._id);
      // A request nobody has answered goes with the person who made it.
      if (school && school.state !== "verified") await ctx.db.delete(school._id);
    }
  },
});

const owner = { ...who, owner: v.boolean() };
/** For the people who run EduClass. The Next server decides who that is. */
export const schoolDesk = query({
  args: owner,
  handler: async (ctx, { secret, owner }) => {
    assertServer(secret);
    if (!owner) throw stop("This page is for the people who run EduClass.");
    const out = [];
    for (const state of ["waiting", "verified", "declined"] as const) {
      const rows = await ctx.db
        .query("schools")
        .withIndex("by_state", (q) => q.eq("state", state))
        .order("desc")
        .take(100);
      for (const s of rows)
        out.push({ id: s._id, name: s.name, region: s.region, state, post: s.post, proof: s.proof, by: await nameOf(ctx, s.askedBy), at: s._creationTime });
    }
    return out;
  },
});

export const decideSchool = mutation({
  args: { ...owner, school: v.string(), yes: v.boolean() },
  handler: async (ctx, { secret, owner, school, yes }) => {
    assertServer(secret);
    if (!owner) throw stop("This page is for the people who run EduClass.");
    const id = ctx.db.normalizeId("schools", school);
    const row = id && (await ctx.db.get(id));
    if (!row) throw stop("That request is no longer there.");
    if (yes) {
      const same = await ctx.db
        .query("schools")
        .withIndex("by_name", (q) => q.eq("name", row.name))
        .take(20);
      if (same.some((s) => s._id !== row._id && s.state === "verified")) throw stop("Another request for this school was already accepted.");
    }
    await ctx.db.patch(row._id, { state: yes ? "verified" : "declined" });
  },
});
