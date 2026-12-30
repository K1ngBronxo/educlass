import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  bulletins: defineTable({
    uid: v.string(),
    scope: v.string(),
    kind: v.string(),
    subject: v.string(),
    text: v.string(),
    question: v.string(),
    approved: v.boolean(),
    likes: v.array(v.string()),
  })
    .index("board", ["scope", "approved"])
    .index("state", ["approved"])
    .index("uid", ["uid"]),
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
  chatSpace: defineTable({ bytes: v.number() }),
  direct: defineTable({
    bytes: v.optional(v.number()),
    from: v.string(),
    to: v.string(),
    pair: v.string(),
    subject: v.string(),
    text: v.string(),
    media: v.optional(v.id("_storage")),
    mime: v.optional(v.string()),
    expires: v.number(),
    reported: v.optional(v.boolean()),
  })
    .index("pair", ["pair"])
    .index("from", ["from"])
    .index("to", ["to"])
    .index("storage", ["media"])
    .index("expiry", ["expires"])
    .index("reports", ["reported"]),
  rooms: defineTable({
    group: v.id("groups"),
    revision: v.number(),
    until: v.number(),
    notes: v.string(),
    page: v.number(),
    book: v.string(),
    drawing: v.string(),
    editor: v.string(),
  })
    .index("by_group", ["group"])
    .index("editor", ["editor"]),
  people: defineTable({
    chatUsage: v.optional(v.object({ start: v.number(), count: v.number(), files: v.number(), bytes: v.number() })),
    handle: v.optional(v.string()),
    handleClaimedAt: v.optional(v.number()),
    role: v.optional(v.union(v.literal("student"), v.literal("teacher"), v.literal("parent"), v.literal("other"))),
    ageBand: v.optional(v.union(v.literal("under13"), v.literal("teen"), v.literal("adult"))),
    suspended: v.optional(v.boolean()),
    avatar: v.optional(v.string()),
    subjects: v.optional(v.array(v.string())),
    uid: v.string(),
    name: v.string(),
    code: v.string(),
  })
    .index("by_uid", ["uid"])
    .index("by_handle", ["handle"])
    .index("by_code", ["code"]),

  // "asked" waits for `to` to accept. "blocked" means `from` never wants to hear from `to`.
  links: defineTable({
    unreadFor: v.optional(v.string()),
    unreadUntil: v.optional(v.number()),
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

  enrolments: defineTable({ group: v.id("groups"), code: v.string(), label: v.string(), uid: v.optional(v.string()) })
    .index("by_group", ["group"])
    .index("by_code", ["code"]),
  tasks: defineTable({
    group: v.id("groups"),
    title: v.string(),
    body: v.string(),
    due: v.number(),
    kind: v.union(v.literal("quiz"), v.literal("homework"), v.literal("material")),
    questions: v.array(v.object({ prompt: v.string(), options: v.array(v.string()), answer: v.number() })),
    topic: v.optional(v.string()),
    file: v.optional(v.id("files")),
  }).index("by_group", ["group"]),
  scripts: defineTable({ group: v.id("groups"), response: v.string(), feedback: v.optional(v.string()) }).index("by_group", [
    "group",
  ]),
  returns: defineTable({
    group: v.id("groups"),
    task: v.id("tasks"),
    uid: v.string(),
    script: v.id("scripts"),
    score: v.optional(v.number()),
    /** What was chosen in a quiz, so a teacher can see which questions were hard */
    answers: v.optional(v.array(v.number())),
  })
    .index("by_group", ["group"])
    .index("by_task", ["task", "uid"])
    .index("by_student", ["group", "uid"]),
  competitors: defineTable({
    uid: v.string(),
    alias: v.string(),
    school: v.string(),
    region: v.string(),
    visible: v.boolean(),
    icon: v.number(),
    avatar: v.optional(v.string()),
  }).index("by_uid", ["uid"]),
  standings: defineTable({
    uid: v.string(),
    period: v.string(),
    school: v.string(),
    region: v.string(),
    alias: v.string(),
    icon: v.number(),
    maths: v.number(),
    science: v.number(),
    english: v.optional(v.number()),
    social: v.optional(v.number()),
    computing: v.optional(v.number()),
    technical: v.optional(v.number()),
    avatar: v.optional(v.string()),
    xp: v.number(),
  })
    .index("by_user", ["uid", "period"])
    .index("by_xp", ["period", "xp"])
    .index("by_school", ["period", "school", "xp"])
    .index("by_region", ["period", "region", "xp"])
    .index("by_maths", ["period", "maths"])
    .index("by_science", ["period", "science"])
    .index("by_english", ["period", "english"])
    .index("by_social", ["period", "social"])
    .index("by_computing", ["period", "computing"])
    .index("by_technical", ["period", "technical"]),
  schoolScores: defineTable({ school: v.string(), period: v.string(), xp: v.number(), players: v.number() })
    .index("by_school", ["period", "school"])
    .index("by_xp", ["period", "xp"]),
  runs: defineTable({
    uid: v.string(),
    week: v.string(),
    month: v.string(),
    subject: v.string(),
    first: v.number(),
    best: v.number(),
    tries: v.number(),
    xp: v.number(),
  })
    .index("by_week", ["week", "uid", "subject"])
    .index("by_month", ["month", "uid"])
    .index("by_uid", ["uid"]),
  // Originals of what was uploaded. No group means it is in someone's own library.
  // Several rows can point to the same stored bytes, which go when the last row does.
  files: defineTable({
    uid: v.string(),
    group: v.union(v.id("groups"), v.null()),
    storage: v.id("_storage"),
    name: v.string(),
    kind: v.string(),
    size: v.number(),
    folder: v.string(),
    at: v.number(),
  })
    .index("by_group", ["group"])
    .index("by_uid", ["uid", "group"])
    .index("by_storage", ["storage"]),

  // A school is only "verified" once a person who runs EduClass has checked it.
  schools: defineTable({
    name: v.string(),
    region: v.string(),
    code: v.string(),
    state: v.union(v.literal("waiting"), v.literal("verified"), v.literal("declined")),
    askedBy: v.string(),
    post: v.string(),
    proof: v.string(),
  })
    .index("by_name", ["name"])
    .index("by_code", ["code"])
    .index("by_state", ["state"]),
  staff: defineTable({ school: v.id("schools"), uid: v.string(), head: v.boolean(), approved: v.boolean() })
    .index("by_school", ["school", "uid"])
    .index("by_uid", ["uid"]),

  // A student makes the code, a parent uses it, and the student says yes before anything is shown.
  family: defineTable({
    child: v.string(),
    parent: v.string(),
    code: v.string(),
    state: v.union(v.literal("open"), v.literal("asked"), v.literal("linked")),
  })
    .index("by_child", ["child"])
    .index("by_parent", ["parent"])
    .index("by_code", ["code"]),

  // When an account was deleted, so a device still signed in cannot put its data back.
  closed: defineTable({ uid: v.string(), at: v.number() }).index("by_uid", ["uid"]),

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

  // Server-authoritative timed WASSCE / BECE / Custom Quiz sessions (answers & timer never trust the client).
  examSessions: defineTable({
    uid: v.string(),
    kind: v.union(v.literal("wassce"), v.literal("bece"), v.literal("custom")),
    subject: v.string(),
    topic: v.string(),
    mode: v.string(),
    difficulty: v.string(),
    questionsJson: v.string(),
    startedAt: v.number(),
    expiresAt: v.number(),
    submittedAt: v.optional(v.number()),
    strikes: v.number(),
    flagged: v.boolean(),
    autoSubmitted: v.boolean(),
    scorePct: v.optional(v.number()),
    resultJson: v.optional(v.string()),
  }).index("by_uid", ["uid", "startedAt"]),

  // Tracks file upload slot ownership so one user cannot claim or delete another user's unattached storage upload.
  uploadIntents: defineTable({
    uid: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    used: v.boolean(),
  }).index("by_uid", ["uid"]),
});
