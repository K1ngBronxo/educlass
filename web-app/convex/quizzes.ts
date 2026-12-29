import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listCustomRooms = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db.query("quizRooms").order("desc").collect();
  },
});

export const createQuizRoom = mutation({
  args: {
    title: v.string(),
    subjectId: v.string(),
    topicArea: v.string(),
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
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const user = await ctx.db.get(userId);
    return await ctx.db.insert("quizRooms", {
      ...args,
      title: args.title.trim(),
      topicArea: args.topicArea.trim(),
      hostId: userId,
      hostName: user?.displayName ?? user?.name ?? "SHS Student",
      createdAt: Date.now(),
    });
  },
});

export const submitQuizScore = mutation({
  args: {
    roomKey: v.string(),
    score: v.number(),
    total: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const user = await ctx.db.get(userId);
    const percentage = args.total > 0 ? Math.round((args.score / args.total) * 100) : 0;

    await ctx.db.insert("quizSubmissions", {
      roomKey: args.roomKey,
      userId,
      studentName: user?.displayName ?? user?.name ?? "Student",
      school: user?.school ?? "SHS Ghana",
      score: args.score,
      total: args.total,
      percentage,
      submittedAt: Date.now(),
    });
  },
});

export const listLeaderboard = query({
  args: { roomKey: v.string() },
  handler: async (ctx, { roomKey }) => {
    const rows = await ctx.db
      .query("quizSubmissions")
      .withIndex("by_room", (q) => q.eq("roomKey", roomKey))
      .collect();

    // Best submission per unique student UID
    const bestByUid = new Map<string, (typeof rows)[0]>();
    for (const r of rows) {
      const prev = bestByUid.get(r.userId);
      if (!prev || r.percentage > prev.percentage || (r.percentage === prev.percentage && r.submittedAt < prev.submittedAt)) {
        bestByUid.set(r.userId, r);
      }
    }

    return Array.from(bestByUid.values())
      .sort((a, b) => b.percentage - a.percentage || a.submittedAt - b.submittedAt)
      .slice(0, 20);
  },
});
