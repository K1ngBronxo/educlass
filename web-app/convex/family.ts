import { v } from "convex/values";
import { HOUR, membership, person, schoolOf, stop, who } from "./common";
import { assertServer, mutation, query, type Read } from "./shared";

const LASTS = 48 * HOUR;
const parentsOf = (ctx: Read, child: string) =>
  ctx.db
    .query("family")
    .withIndex("by_child", (q) => q.eq("child", child))
    .take(20);
const childrenFor = (ctx: Read, parent: string) =>
  ctx.db
    .query("family")
    .withIndex("by_parent", (q) => q.eq("parent", parent))
    .take(20);

/** The student makes a code to give to one parent. A new code replaces an unused one. */
export const familyCode = mutation({
  args: { ...who, code: v.string() },
  handler: async (ctx, { secret, uid, code }) => {
    assertServer(secret);
    const rows = await parentsOf(ctx, uid);
    for (const r of rows) if (r.state === "open") await ctx.db.delete(r._id);
    if (rows.filter((r) => r.state !== "open").length >= 4) throw stop("You can link up to four parents or guardians.");
    await ctx.db.insert("family", { child: uid, parent: "", code, state: "open" });
  },
});

export const claimChild = mutation({
  args: { ...who, code: v.string() },
  handler: async (ctx, { secret, uid, code }) => {
    assertServer(secret);
    const row = await ctx.db
      .query("family")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (row?.state !== "open" || Date.now() - row._creationTime > LASTS)
      throw stop("That family code has expired or was used. Ask your child for a new one.");
    if (row.child === uid) throw stop("This is your own code. Give it to your parent or guardian.");
    const have = await childrenFor(ctx, uid);
    if (have.some((r) => r.child === row.child)) throw stop("You have already asked to link with this student.");
    if (have.length >= 10) throw stop("You can link up to ten children.");
    await ctx.db.patch(row._id, { parent: uid, state: "asked", code: "" });
    return (await person(ctx, row.child))?.name ?? "Your child";
  },
});

/** Only the student can say yes. Either side can end it at any time. */
export const answerFamily = mutation({
  args: { ...who, id: v.string(), yes: v.boolean() },
  handler: async (ctx, { secret, uid, id, yes }) => {
    assertServer(secret);
    const fid = ctx.db.normalizeId("family", id);
    const row = fid && (await ctx.db.get(fid));
    if (!row || (row.child !== uid && row.parent !== uid)) throw stop("That link is no longer there.");
    if (!yes) return void (await ctx.db.delete(row._id));
    if (row.child !== uid || row.state !== "asked") throw stop("Only the student can agree to this.");
    await ctx.db.patch(row._id, { state: "linked" });
  },
});

export const family = query({
  args: who,
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    const face = async (other: string) => {
      const p = await person(ctx, other);
      return { uid: other, name: p?.name ?? "Someone", avatar: p?.avatar ?? "" };
    };
    const up = await parentsOf(ctx, uid);
    const code = up.find((r) => r.state === "open" && Date.now() - r._creationTime < LASTS);
    return {
      code: code?.code ?? "",
      expires: code ? code._creationTime + LASTS : 0,
      parents: await Promise.all(
        up.filter((r) => r.state !== "open").map(async (r) => ({ id: r._id, linked: r.state === "linked", ...(await face(r.parent)) })),
      ),
      children: await Promise.all(
        (await childrenFor(ctx, uid)).map(async (r) => ({ id: r._id, linked: r.state === "linked", ...(await face(r.child)) })),
      ),
    };
  },
});

/** What a linked parent sees: marks, feedback and missing work. Never the answers their child wrote. */
export const childReport = query({
  args: { ...who, id: v.string() },
  handler: async (ctx, { secret, uid, id }) => {
    assertServer(secret);
    const fid = ctx.db.normalizeId("family", id);
    const row = fid && (await ctx.db.get(fid));
    if (!row || row.parent !== uid || row.state !== "linked") throw stop("Your child has not agreed to share this.");
    const child = await person(ctx, row.child);
    const mine = await ctx.db
      .query("members")
      .withIndex("by_uid", (q) => q.eq("uid", row.child))
      .take(40);
    const classes = [];
    for (const m of mine) {
      const g = await ctx.db.get(m.group);
      if (!g?.teacher || g.teacher === row.child || m.parentRole || !(await membership(ctx, g._id, row.child))) continue;
      const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_group", (q) => q.eq("group", g._id))
        .order("desc")
        .take(40);
      const work = [];
      for (const t of tasks) {
        if (t.kind === "material") continue;
        const done = await ctx.db
          .query("returns")
          .withIndex("by_task", (q) => q.eq("task", t._id).eq("uid", row.child))
          .first();
        if (!done && t.due && t.due < m._creationTime) continue;
        const script = done && (await ctx.db.get(done.script));
        work.push({
          title: t.title,
          kind: t.kind,
          due: t.due,
          at: done?._creationTime ?? 0,
          score: done?.score ?? null,
          feedback: script?.feedback ?? "",
          missing: !done && !!t.due && t.due < Date.now(),
        });
      }
      classes.push({
        name: g.name,
        subjectId: g.subjectId ?? "",
        teacher: (await person(ctx, g.teacher))?.name ?? "Someone",
        school: await schoolOf(ctx, g.teacher),
        work,
      });
    }
    return { name: child?.name ?? "Your child", avatar: child?.avatar ?? "", classes };
  },
});
