import { v } from "convex/values";
import {
  type DataModelFromSchemaDefinition,
  type MutationBuilder,
  mutationGeneric,
  type QueryBuilder,
  queryGeneric,
} from "convex/server";
import schema from "./schema";

type DataModel = DataModelFromSchemaDefinition<typeof schema>;
const query = queryGeneric as QueryBuilder<DataModel, "public">;
const mutation = mutationGeneric as MutationBuilder<DataModel, "public">;

// Every function is called by the Next.js server only, which proves itself with
// a shared secret. Browsers never talk to Convex directly.
function assertServer(secret: string) {
  const expected = process.env.BACKEND_SECRET;
  if (!expected || expected.length < 24) throw new Error("BACKEND_SECRET is not set");
  let diff = secret.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (secret.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  if (diff !== 0) throw new Error("Not allowed");
}

export const accountByEmail = query({
  args: { secret: v.string(), email: v.string() },
  handler: async (ctx, { secret, email }) => {
    assertServer(secret);
    const row = await ctx.db
      .query("accounts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    return row ? { uid: row.uid, passwordHash: row.passwordHash } : null;
  },
});

export const createAccount = mutation({
  args: { secret: v.string(), email: v.string(), uid: v.string(), passwordHash: v.string() },
  handler: async (ctx, { secret, ...account }) => {
    assertServer(secret);
    const taken = await ctx.db
      .query("accounts")
      .withIndex("by_email", (q) => q.eq("email", account.email))
      .unique();
    if (taken) return false;
    await ctx.db.insert("accounts", { ...account, createdAt: Date.now() });
    return true;
  },
});

const change = v.object({
  key: v.string(),
  data: v.string(),
  updatedAt: v.number(),
  deleted: v.boolean(),
});

export const push = mutation({
  args: { secret: v.string(), uid: v.string(), changes: v.array(change) },
  handler: async (ctx, { secret, uid, changes }) => {
    assertServer(secret);
    const syncedAt = Date.now();
    for (const c of changes) {
      const existing = await ctx.db
        .query("records")
        .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", c.key))
        .unique();
      if (!existing) await ctx.db.insert("records", { uid, ...c, syncedAt });
      else if (c.updatedAt > existing.updatedAt) await ctx.db.patch(existing._id, { ...c, syncedAt });
    }
  },
});

export const pull = query({
  args: { secret: v.string(), uid: v.string(), since: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { secret, uid, since, cursor }) => {
    assertServer(secret);
    const page = await ctx.db
      .query("records")
      .withIndex("by_uid_synced", (q) => q.eq("uid", uid).gte("syncedAt", since))
      .paginate({ cursor, numItems: 40 });
    return {
      records: page.page.map((r) => ({
        key: r.key,
        data: r.data,
        updatedAt: r.updatedAt,
        deleted: r.deleted,
        syncedAt: r.syncedAt,
      })),
      cursor: page.continueCursor,
      done: page.isDone,
    };
  },
});

export const hit = mutation({
  args: { secret: v.string(), key: v.string(), limit: v.number(), windowMs: v.number() },
  handler: async (ctx, { secret, key, limit, windowMs }) => {
    assertServer(secret);
    const now = Date.now();
    const row = await ctx.db
      .query("limits")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!row) {
      await ctx.db.insert("limits", { key, windowStart: now, count: 1 });
      return true;
    }
    if (now - row.windowStart >= windowMs) {
      await ctx.db.patch(row._id, { windowStart: now, count: 1 });
      return true;
    }
    if (row.count >= limit) return false;
    await ctx.db.patch(row._id, { count: row.count + 1 });
    return true;
  },
});

export const trial = query({
  args: { secret: v.string(), uid: v.string() },
  handler: async (ctx, { secret, uid }) => {
    assertServer(secret);
    const row = await ctx.db.query("trials").withIndex("by_uid", q => q.eq("uid", uid)).unique();
    return row && { expires: row.expires, ciphertext: row.expires > Date.now() ? row.ciphertext : "" };
  },
});

export const changeTrial = mutation({
  args: { secret: v.string(), uid: v.string(), ciphertext: v.string() },
  handler: async (ctx, { secret, uid, ciphertext }) => {
    assertServer(secret);
    const row = await ctx.db.query("trials").withIndex("by_uid", q => q.eq("uid", uid)).unique();
    if (!ciphertext) {
      if (row) await ctx.db.patch(row._id, { ciphertext: "" });
      return true;
    }
    if (row) return false;
    const expires = Date.now() + 7 * 86400000;
    const id = await ctx.db.insert("trials", { uid, ciphertext, expires });
    await ctx.scheduler.runAt(expires, internal.backend.eraseTrial, { id });
    return true;
  },
});

import { anyApi as internal, internalMutationGeneric } from "convex/server";
export const eraseTrial = internalMutationGeneric({
  args: { id: v.id("trials") },
  handler: async (ctx, { id }) => { await ctx.db.patch(id, { ciphertext: "" }); },
});
