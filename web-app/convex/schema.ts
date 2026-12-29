import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  // Extended student user table — each signup receives a unique Convex Id<"users"> UID
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    // EDUCLASS student profile customization
    displayName: v.optional(v.string()),
    school: v.optional(v.string()),
    formLevel: v.optional(v.string()),
    programme: v.optional(v.string()),
    focusSubjects: v.optional(v.array(v.string())),
    avatarColor: v.optional(v.string()),
    bio: v.optional(v.string()),
    onboarded: v.optional(v.boolean()),
    lastSeenAt: v.optional(v.number()),
  })
    .index("email", ["email"])
    .index("by_school", ["school"]),

  // Per-UID NotebookLM study sources (uploaded PDFs in Convex Storage + personal notes)
  studentSources: defineTable({
    userId: v.id("users"),
    subjectId: v.string(),
    title: v.string(),
    kind: v.union(v.literal("pdf_upload"), v.literal("text_note")),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSizeBytes: v.optional(v.number()),
    extractedText: v.string(),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_active", ["userId", "isActive"]),

  // Per-UID active curated WASSCE packs + completed daily topics + bookmarked news
  studentState: defineTable({
    userId: v.id("users"),
    activeCuratedPdfIds: v.array(v.string()),
    completedDailyTopicIds: v.array(v.string()),
    savedPdfIds: v.array(v.string()),
    bookmarkedNewsIds: v.array(v.string()),
  }).index("by_user", ["userId"]),

  // Per-UID EduClass AI Studio messages (grounded in Gemini Helium)
  aiMessages: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    mode: v.union(
      v.literal("chat"),
      v.literal("study_guide"),
      v.literal("flashcards"),
      v.literal("practice_quiz"),
    ),
    text: v.string(),
    citations: v.array(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Real-time Discord-style Study Groups
  studyGroups: defineTable({
    name: v.string(),
    subjectId: v.string(),
    motto: v.string(),
    adminId: v.id("users"),
    adminName: v.string(),
    memberIds: v.array(v.id("users")),
    createdAt: v.number(),
  }).index("by_subject", ["subjectId"]),

  groupChannels: defineTable({
    groupId: v.id("studyGroups"),
    name: v.string(),
    description: v.string(),
    isGeneral: v.boolean(),
    adminOnlyPost: v.boolean(),
    createdAt: v.number(),
  }).index("by_group", ["groupId"]),

  groupMessages: defineTable({
    groupId: v.id("studyGroups"),
    channelId: v.id("groupChannels"),
    senderId: v.id("users"),
    senderName: v.string(),
    senderSchool: v.string(),
    isAdmin: v.boolean(),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_channel", ["channelId"]),

  // Group-admin scheduled Assigned Classes with live countdown & waiting gate
  assignedClasses: defineTable({
    groupId: v.id("studyGroups"),
    groupName: v.string(),
    subjectId: v.string(),
    title: v.string(),
    hostId: v.id("users"),
    hostName: v.string(),
    scheduledAt: v.number(),
    youtubeVideoId: v.string(),
    prepNote: v.string(),
    createdAt: v.number(),
  }).index("by_scheduled", ["scheduledAt"]),

  // Real student-to-student friendships (zero mock friends)
  friendships: defineTable({
    requesterId: v.id("users"),
    addresseeId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("accepted")),
    createdAt: v.number(),
  })
    .index("by_requester", ["requesterId"])
    .index("by_addressee", ["addresseeId"]),

  // Real-time multi-student Live Quiz Rooms & Leaderboards
  quizRooms: defineTable({
    title: v.string(),
    subjectId: v.string(),
    topicArea: v.string(),
    hostId: v.id("users"),
    hostName: v.string(),
    secondsPerQuestion: v.number(),
    questions: v.array(
      v.object({
        prompt: v.string(),
        options: v.array(v.string()),
        correctIndex: v.number(),
        explanation: v.string(),
        yearTag: v.string(),
      }),
    ),
    createdAt: v.number(),
  }).index("by_subject", ["subjectId"]),

  quizSubmissions: defineTable({
    roomKey: v.string(),
    userId: v.id("users"),
    studentName: v.string(),
    school: v.string(),
    score: v.number(),
    total: v.number(),
    percentage: v.number(),
    submittedAt: v.number(),
  })
    .index("by_room", ["roomKey"])
    .index("by_user", ["userId"]),

  examPlans: defineTable({
    userId: v.id("users"),
    title: v.string(),
    subjectId: v.string(),
    examDate: v.string(),
    targetGrade: v.string(),
    completedSteps: v.array(v.number()),
    materialNotes: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  whiteboardSessions: defineTable({
    userId: v.id("users"),
    prompt: v.string(),
    steps: v.array(
      v.object({
        title: v.string(),
        formula: v.string(),
        explanation: v.string(),
        highlight: v.string(),
      }),
    ),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  dailyTasks: defineTable({
    userId: v.id("users"),
    title: v.string(),
    subjectId: v.string(),
    estimatedMinutes: v.string(),
    focusCue: v.string(),
    done: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
});
