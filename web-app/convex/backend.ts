import { anyApi as internal, internalMutationGeneric } from "convex/server";
import { v } from "convex/values";
import { assertServer, mutation, query } from "./shared";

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

const VALID_ROLES = new Set(["student", "teacher", "parent", "other"] as const);
type RoleVal = "student" | "teacher" | "parent" | "other";
type AgeBandVal = "under13" | "teen" | "adult";

function ageBandFrom(age: unknown): AgeBandVal | undefined {
  if (typeof age !== "number" || !Number.isInteger(age) || age < 1 || age > 100) return undefined;
  return age >= 18 ? "adult" : age >= 13 ? "teen" : "under13";
}

export const push = mutation({
  args: { secret: v.string(), uid: v.string(), changes: v.array(change) },
  handler: async (ctx, { secret, uid, changes }) => {
    assertServer(secret);
    const syncedAt = Date.now();
    for (const c of changes) {
      let data = c.data;
      if (c.key === "profile:me" && !c.deleted) {
        try {
          const parsed = JSON.parse(c.data) as Record<string, unknown>;
          const personRow = await ctx.db
            .query("people")
            .withIndex("by_uid", (q) => q.eq("uid", uid))
            .unique();
          const incomingRole =
            typeof parsed.role === "string" && VALID_ROLES.has(parsed.role as RoleVal) ? (parsed.role as RoleVal) : undefined;
          const incomingBand = ageBandFrom(parsed.age);

          if (personRow) {
            const patch: { role?: RoleVal; ageBand?: AgeBandVal } = {};
            if (!personRow.role && incomingRole) {
              patch.role = incomingRole;
            } else if (personRow.role && incomingRole && personRow.role !== incomingRole) {
              // Prevent client-side role spoofing/escalation (e.g., student changing to teacher).
              parsed.role = personRow.role;
              data = JSON.stringify(parsed);
            }
            if (incomingBand) {
              if (!personRow.ageBand) {
                patch.ageBand = incomingBand;
              } else if (personRow.ageBand !== "adult" && incomingBand === "adult") {
                // Aging up from under13/teen -> adult is allowed; adult -> teen is never allowed.
                patch.ageBand = "adult";
              } else if (personRow.ageBand === "under13" && incomingBand === "teen") {
                patch.ageBand = "teen";
              }
            }
            if (patch.role || patch.ageBand) await ctx.db.patch(personRow._id, patch);
          }
        } catch {}
      }
      const existing = await ctx.db
        .query("records")
        .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", c.key))
        .unique();
      if (!existing) await ctx.db.insert("records", { uid, ...c, data, syncedAt });
      else if (c.updatedAt > existing.updatedAt) await ctx.db.patch(existing._id, { ...c, data, syncedAt });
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

export const eraseTrial = internalMutationGeneric({
  args: { id: v.id("trials") },
  handler: async (ctx, { id }) => { await ctx.db.patch(id, { ciphertext: "" }); },
});
