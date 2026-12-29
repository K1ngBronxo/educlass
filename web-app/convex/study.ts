import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// --- Exam Prep 10-Step Mastery Plans ---

export const listMyExamPlans = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("examPlans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const createExamPlan = mutation({
  args: {
    title: v.string(),
    subjectId: v.string(),
    examDate: v.string(),
    targetGrade: v.string(),
    materialNotes: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.db.insert("examPlans", {
      userId,
      title: args.title.trim(),
      subjectId: args.subjectId,
      examDate: args.examDate,
      targetGrade: args.targetGrade,
      completedSteps: [],
      materialNotes: args.materialNotes.slice(0, 12000),
      createdAt: Date.now(),
    });
  },
});

export const toggleExamPlanStep = mutation({
  args: {
    planId: v.id("examPlans"),
    stepNumber: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const plan = await ctx.db.get(args.planId);
    if (!plan || plan.userId !== userId) throw new Error("Not authorized");

    const exists = plan.completedSteps.includes(args.stepNumber);
    const nextSteps = exists
      ? plan.completedSteps.filter((n) => n !== args.stepNumber)
      : [...plan.completedSteps, args.stepNumber].sort((a, b) => a - b);

    await ctx.db.patch(args.planId, { completedSteps: nextSteps });
  },
});

export const deleteExamPlan = mutation({
  args: { planId: v.id("examPlans") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const plan = await ctx.db.get(args.planId);
    if (!plan || plan.userId !== userId) throw new Error("Not authorized");
    await ctx.db.delete(args.planId);
  },
});

// --- Interactive Whiteboard Sessions ---

export const listMyWhiteboardSessions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("whiteboardSessions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(20);
  },
});

export const saveWhiteboardSession = mutation({
  args: {
    prompt: v.string(),
    steps: v.array(
      v.object({
        title: v.string(),
        formula: v.string(),
        explanation: v.string(),
        highlight: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.db.insert("whiteboardSessions", {
      userId,
      prompt: args.prompt.trim().slice(0, 500),
      steps: args.steps.slice(0, 12),
      createdAt: Date.now(),
    });
  },
});

// --- AI-Managed Daily Study Tasks ---

export const listMyDailyTasks = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("dailyTasks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const replaceDailyTasks = mutation({
  args: {
    tasks: v.array(
      v.object({
        title: v.string(),
        subjectId: v.string(),
        estimatedMinutes: v.string(),
        focusCue: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("dailyTasks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }

    const now = Date.now();
    for (let i = 0; i < args.tasks.length; i++) {
      const t = args.tasks[i];
      await ctx.db.insert("dailyTasks", {
        userId,
        title: t.title.trim(),
        subjectId: t.subjectId,
        estimatedMinutes: t.estimatedMinutes,
        focusCue: t.focusCue,
        done: false,
        createdAt: now + i,
      });
    }
  },
});

export const toggleDailyTask = mutation({
  args: { taskId: v.id("dailyTasks") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const row = await ctx.db.get(args.taskId);
    if (!row || row.userId !== userId) throw new Error("Not authorized");
    await ctx.db.patch(args.taskId, { done: !row.done });
  },
});
