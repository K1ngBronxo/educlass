import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  trials: defineTable({ uid: v.string(), ciphertext: v.string(), expires: v.number() })
    .index("by_uid", ["uid"])
    .index("by_expiry", ["expires"]),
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

  // What other students can see of someone: a first name and a code to share. Never an email.
  people: defineTable({ subjects: v.optional(v.array(v.string())), uid: v.string(), name: v.string(), code: v.string() })
    .index("by_uid", ["uid"])
    .index("by_code", ["code"]),

  // "asked" waits for `to` to accept. "blocked" means `from` never wants to hear from `to`.
  links: defineTable({
    from: v.string(),
    to: v.string(),
    state: v.union(v.literal("asked"), v.literal("friends"), v.literal("blocked")),
  })
    .index("by_from", ["from", "to"])
    .index("by_to", ["to", "from"]),

  // A sub-group has a parent and no code of its own: only its admins put people in.
  groups: defineTable({
    subjectId: v.optional(v.string()),
    teacher: v.optional(v.string()),
    name: v.string(),
    code: v.string(),
    parent: v.union(v.id("groups"), v.null()),
  })
    .index("by_code", ["code"])
    .index("by_parent", ["parent"]),
  members: defineTable({ parentRole: v.optional(v.boolean()), group: v.id("groups"), uid: v.string(), admin: v.boolean() })
    .index("by_group", ["group", "uid"])
    .index("by_uid", ["uid"]),
  messages: defineTable({
    kind: v.optional(v.union(v.literal("question"), v.literal("note"), v.literal("resource"), v.literal("answer"))),
    title: v.optional(v.string()),
    thread: v.optional(v.id("messages")),
    board: v.optional(v.boolean()),
    group: v.id("groups"),
    uid: v.string(),
    text: v.string(),
    reports: v.array(v.string()),
  })
    .index("by_group", ["group"])
    .index("by_board", ["group", "board", "thread"]),

  classes: defineTable({
    group: v.id("groups"),
    uid: v.string(),
    subjectId: v.string(),
    title: v.string(),
    at: v.number(),
    link: v.string(),
    startedAt: v.union(v.number(), v.null()),
    over: v.boolean(),
  }).index("by_group", ["group", "over", "at"]),

  // `turn` is the question on screen, -1 before the start. Questions are kept as JSON.
  quizzes: defineTable({
    code: v.string(),
    host: v.string(),
    title: v.string(),
    questions: v.string(),
    turn: v.number(),
    since: v.number(),
    over: v.boolean(),
  }).index("by_code", ["code"]),
  players: defineTable({
    quiz: v.id("quizzes"),
    uid: v.string(),
    name: v.string(),
    score: v.number(),
    turn: v.number(),
    chosen: v.number(),
    gained: v.number(),
  }).index("by_quiz", ["quiz", "uid"]),

  // Fixed-window counters for sign-in and AI limits.
  limits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
