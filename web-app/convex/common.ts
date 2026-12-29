import type { GenericId } from "convex/values";
import { ConvexError, v } from "convex/values";
import type { Read, Write } from "./shared";

/** Shown to the student as it is. */
export const stop = (message: string) => new ConvexError(message);
export const who = { secret: v.string(), uid: v.string() };

export const HOUR = 3_600_000;
export const MAX_MEMBERS = 200;

export type GroupId = GenericId<"groups">;

export const person = (ctx: Read, uid: string) =>
  ctx.db
    .query("people")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .unique();
export const nameOf = async (ctx: Read, uid: string) => (await person(ctx, uid))?.name ?? "Someone";
export const membership = (ctx: Read, group: GroupId, uid: string) =>
  ctx.db
    .query("members")
    .withIndex("by_group", (q) => q.eq("group", group).eq("uid", uid))
    .unique();
export const linkFrom = (ctx: Read, from: string, to: string) =>
  ctx.db
    .query("links")
    .withIndex("by_from", (q) => q.eq("from", from).eq("to", to))
    .unique();

/** The group and this student's place in it, or a refusal that does not say whether the group exists. */
export async function enter(ctx: Read, id: string, uid: string, admin = false) {
  const group = ctx.db.normalizeId("groups", id);
  const row = group && (await membership(ctx, group, uid));
  const data = row && (await ctx.db.get(row.group));
  if (!row || !data) throw stop("You are not in this group.");
  if (admin && !row.admin) throw stop("Only an admin of this group can do that.");
  return { group: data, me: row };
}

export const membersOf = (ctx: Read, group: GroupId) =>
  ctx.db
    .query("members")
    .withIndex("by_group", (q) => q.eq("group", group))
    .take(MAX_MEMBERS);
export const childrenOf = (ctx: Read, group: GroupId) =>
  ctx.db
    .query("groups")
    .withIndex("by_parent", (q) => q.eq("parent", group))
    .collect();

export async function classroom(ctx: Read, id: string, uid: string, owner = false) {
  const { group, me } = await enter(ctx, id, uid);
  if (!group.teacher || (owner && group.teacher !== uid)) throw stop("Only the classroom teacher can do that.");
  return { group, me, teacher: group.teacher === uid };
}


/** The verified school this person teaches at, or nothing. */
export async function schoolOf(ctx: Read, uid: string): Promise<string> {
  const rows = await ctx.db
    .query("staff")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .take(5);
  for (const row of rows) {
    const school = row.approved ? await ctx.db.get(row.school) : null;
    if (school?.state === "verified") return school.name;
  }
  return "";
}

/** Drops one file row, and the stored bytes when nothing else points at them. */
export async function dropFile(ctx: Write, id: GenericId<"files">) {
  const row = await ctx.db.get(id);
  if (!row) return;
  await ctx.db.delete(id);
  await freeStorage(ctx, row.storage);
}
export async function freeStorage(ctx: Write, storage: GenericId<"_storage">) {
  const used = await ctx.db
    .query("files")
    .withIndex("by_storage", (q) => q.eq("storage", storage))
    .first();
  if(!used && await ctx.db.query("direct").withIndex("storage",q=>q.eq("media",storage)).first())return;
  if (!used && (await ctx.db.system.get("_storage", storage))) await ctx.storage.delete(storage);
}

/** Everything in a group. */
export async function eraseGroup(ctx: Write, id: GroupId) {
  for (const table of ["rooms","messages", "classes", "enrolments", "tasks", "returns", "scripts"] as const) {
    for (const row of await ctx.db
      .query(table)
      .withIndex("by_group", (q) => q.eq("group", id))
      .take(2000))
      await ctx.db.delete(row._id);
  }
  for (const f of await ctx.db
    .query("files")
    .withIndex("by_group", (q) => q.eq("group", id))
    .take(400))
    await dropFile(ctx, f._id);
  await ctx.db.delete(id);
}

/** Takes someone out, and never leaves a group without an admin. */
export async function takeOut(ctx: Write, group: GroupId, uid: string) {
  const row = await membership(ctx, group, uid);
  if (!row) return;
  for (const seat of await ctx.db
    .query("enrolments")
    .withIndex("by_group", (q) => q.eq("group", group))
    .take(MAX_MEMBERS))
    if (seat.uid === uid) await ctx.db.delete(seat._id);
  await ctx.db.delete(row._id);
  const left = await membersOf(ctx, group);
  if (!left.length) return eraseGroup(ctx, group);
  if (!left.some((m) => m.admin)) {
    // A parent only looks after a group when nobody else is left.
    const others = left.filter((m) => !m.parentRole);
    const next = (others.length ? others : left).reduce((a, b) => (a._creationTime < b._creationTime ? a : b));
    await ctx.db.patch(next._id, { admin: true });
  }
}

// A single transactional counter bounds chat storage across the whole deployment.
// Private library and classroom files are accounted for independently.
export async function chatSpace(ctx:Write,change:number){
 const meter=await ctx.db.query("chatSpace").unique();
 const bytes=Math.max(0,(meter?.bytes??0)+change);
 if(bytes>256_000_000)throw stop("Study media storage is full. Send text or try again later.");
 if(meter)await ctx.db.patch(meter._id,{bytes});else await ctx.db.insert("chatSpace",{bytes})
}
export async function removeDirect(ctx:Write,row:{_id:GenericId<"direct">;media?:GenericId<"_storage">;bytes?:number}){
 if(row.media){
 if(await ctx.db.system.get("_storage",row.media))await ctx.storage.delete(row.media);
 await chatSpace(ctx,-(row.bytes??0));
 }
 await ctx.db.delete(row._id)
}
