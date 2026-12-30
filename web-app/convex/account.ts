import { v } from "convex/values";
import { removeDirect,childrenOf, dropFile, person, takeOut, who } from "./common";
import { assertServer, mutation, query } from "./shared";
import { schoolDelta } from "./together";

/** Zero, or when this account was last deleted. */
export const closedAt = query({
  args: who,
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    return (
      (
        await ctx.db
          .query("closed")
          .withIndex("by_uid", (q) => q.eq("uid", uid))
          .unique()
      )?.at ?? 0
    );
  },
});

/**
 * Deletes one person's data a part at a time, because a single change to the database has a size limit.
 * The server calls it until it says true. The sign-in row goes last, so a stopped deletion can be run again.
 */
export const erase = mutation({
  args: { ...who, email: v.string(), code: v.string() },
  handler: async (ctx, { secret, uid, email, code }) => {
    assertServer(secret);
    const shut = await ctx.db
      .query("closed")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .unique();
    if (shut) await ctx.db.patch(shut._id, { at: Date.now() });
    else await ctx.db.insert("closed", { uid, at: Date.now() });

    for(const key of ["from","to"] as const){
 const rows=await ctx.db.query("direct").withIndex(key,q=>q.eq(key,uid)).take(60);
 for(const row of rows){await removeDirect(ctx,row)}
 if(rows.length)return false;
 }
 for(const r of await ctx.db.query("rooms").withIndex("editor",q=>q.eq("editor",uid)).take(100))await ctx.db.delete(r._id);
    const posts=await ctx.db.query("bulletins").withIndex("uid",q=>q.eq("uid",uid)).take(100);
for(const post of posts)await ctx.db.delete(post._id);
if(posts.length)return false;
    const place = await ctx.db
      .query("members")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .first();
    if (place) {
      const said = await ctx.db
        .query("messages")
        .withIndex("by_group", (q) => q.eq("group", place.group))
        .filter((q) => q.eq(q.field("uid"), uid))
        .take(500);
      for (const m of said) await ctx.db.delete(m._id);
      if (said.length === 500) return false;
      for (const r of await ctx.db
        .query("returns")
        .withIndex("by_student", (q) => q.eq("group", place.group).eq("uid", uid))
        .collect()) {
        await ctx.db.delete(r.script);
        await ctx.db.delete(r._id);
      }
      const group = await ctx.db.get(place.group);
      if (group?.teacher === uid) await ctx.db.patch(group._id, { teacher: undefined, code });
      if (group) for (const child of await childrenOf(ctx, group._id)) await takeOut(ctx, child._id, uid);
      await takeOut(ctx, place.group, uid);
      return false;
    }

    const files = await ctx.db
      .query("files")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .take(100);
    for (const f of files) await dropFile(ctx, f._id);
    if (files.length) return false;

    const records = await ctx.db
      .query("records")
      .withIndex("by_uid_key", (q) => q.eq("uid", uid))
      .take(8);
    for (const r of records) await ctx.db.delete(r._id);
    if (records.length) return false;

    for (const s of await ctx.db
      .query("standings")
      .withIndex("by_user", (q) => q.eq("uid", uid))
      .collect()) {
      await schoolDelta(ctx, s.period, s.school, -s.xp, -1);
      await ctx.db.delete(s._id);
    }
    for (const t of await ctx.db.query("trials").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()) {
      // Retain uid + expiry with empty ciphertext so deleting and recreating an account cannot reset a free trial.
      await ctx.db.patch(t._id, { ciphertext: "" });
    }
    for (const row of [
      ...(await ctx.db.query("runs").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()),
      ...(await ctx.db.query("competitors").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()),
      ...(await ctx.db.query("links").withIndex("by_from", (q) => q.eq("from", uid)).collect()),
      ...(await ctx.db.query("links").withIndex("by_to", (q) => q.eq("to", uid)).collect()),
      ...(await ctx.db.query("family").withIndex("by_child", (q) => q.eq("child", uid)).collect()),
      ...(await ctx.db.query("family").withIndex("by_parent", (q) => q.eq("parent", uid)).collect()),
      ...(await ctx.db.query("examSessions").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()),
      ...(await ctx.db.query("uploadIntents").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()),
      ...(await ctx.db.query("limits").withIndex("by_key", (q) => q.eq("key", `login:${email}`)).collect()),
    ])
      await ctx.db.delete(row._id);
    for (const job of await ctx.db.query("staff").withIndex("by_uid", (q) => q.eq("uid", uid)).collect()) {
      const school = await ctx.db.get(job.school);
      if (school && school.state !== "verified" && school.askedBy === uid) await ctx.db.delete(school._id);
      await ctx.db.delete(job._id);
    }
    const me = await person(ctx, uid);
    if (me) await ctx.db.delete(me._id);
    const account = await ctx.db
      .query("accounts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (account?.uid === uid) await ctx.db.delete(account._id);
    return true;
  },
});
