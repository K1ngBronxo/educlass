import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  trials: defineTable({ uid: v.string(), ciphertext: v.string(), expires: v.number() }).index("by_uid", ["uid"]).index("by_expiry", ["expires"]),
  // Email accounts. Google accounts are verified by Google and need no row here.
  accounts: defineTable({
    email: v.string(),
    uid: v.string(),
    passwordHash: v.string(),
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  // One row per student item (profile, material, topic, lesson, card, attempt...).
  records: defineTable({
    uid: v.string(),
    key: v.string(),
    data: v.string(),
    updatedAt: v.number(),
    deleted: v.boolean(),
    syncedAt: v.number(),
  })
    .index("by_uid_key", ["uid", "key"])
    .index("by_uid_synced", ["uid", "syncedAt"]),

  // Fixed-window counters for sign-in and AI limits.
  limits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
