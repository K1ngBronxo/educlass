import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;

    const state = await ctx.db
      .query("studentState")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return {
      uid: user._id,
      email: user.email ?? "",
      displayName: user.displayName ?? user.name ?? "",
      school: user.school ?? "",
      formLevel: user.formLevel ?? "SHS 3",
      programme: user.programme ?? "General Science",
      focusSubjects: user.focusSubjects ?? ["emaths", "core_maths"],
      avatarColor: user.avatarColor ?? "#B44722",
      bio: user.bio ?? "",
      onboarded: Boolean(user.onboarded),
      activeCuratedPdfIds: state?.activeCuratedPdfIds ?? ["pdf_emaths", "pdf_core_maths"],
      completedDailyTopicIds: state?.completedDailyTopicIds ?? [],
      savedPdfIds: state?.savedPdfIds ?? [],
      bookmarkedNewsIds: state?.bookmarkedNewsIds ?? [],
    };
  },
});

export const completeOnboarding = mutation({
  args: {
    displayName: v.string(),
    school: v.string(),
    formLevel: v.string(),
    programme: v.string(),
    focusSubjects: v.array(v.string()),
    avatarColor: v.string(),
    bio: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const cleanName = args.displayName.trim();
    if (!cleanName) throw new Error("Display name is required");

    await ctx.db.patch(userId, {
      displayName: cleanName,
      name: cleanName,
      school: args.school.trim() || "SHS Ghana",
      formLevel: args.formLevel,
      programme: args.programme,
      focusSubjects: args.focusSubjects.length ? args.focusSubjects : ["core_maths"],
      avatarColor: args.avatarColor,
      bio: args.bio?.trim() ?? "",
      onboarded: true,
      lastSeenAt: Date.now(),
    });

    const existing = await ctx.db
      .query("studentState")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!existing) {
      await ctx.db.insert("studentState", {
        userId,
        activeCuratedPdfIds: ["pdf_emaths", "pdf_core_maths"],
        completedDailyTopicIds: [],
        savedPdfIds: [],
        bookmarkedNewsIds: [],
      });
    }
    return { uid: userId };
  },
});

export const toggleStudentFlag = mutation({
  args: {
    field: v.union(
      v.literal("activeCuratedPdfIds"),
      v.literal("completedDailyTopicIds"),
      v.literal("savedPdfIds"),
      v.literal("bookmarkedNewsIds"),
    ),
    itemId: v.string(),
  },
  handler: async (ctx, { field, itemId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    let doc = await ctx.db
      .query("studentState")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!doc) {
      const id = await ctx.db.insert("studentState", {
        userId,
        activeCuratedPdfIds: ["pdf_emaths", "pdf_core_maths"],
        completedDailyTopicIds: [],
        savedPdfIds: [],
        bookmarkedNewsIds: [],
      });
      doc = (await ctx.db.get(id))!;
    }

    const current = doc[field];
    const next = current.includes(itemId)
      ? current.filter((x) => x !== itemId)
      : [...current, itemId];

    await ctx.db.patch(doc._id, { [field]: next });
    return next;
  },
});

export const heartbeat = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    await ctx.db.patch(userId, { lastSeenAt: Date.now() });
  },
});

export const searchStudents = query({
  args: { queryText: v.string() },
  handler: async (ctx, { queryText }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const allUsers = await ctx.db.query("users").collect();
    const q = queryText.trim().toLowerCase();
    const now = Date.now();

    return allUsers
      .filter((u) => u._id !== userId && Boolean(u.onboarded))
      .filter((u) => {
        if (!q) return true;
        const hay = `${u.displayName ?? u.name ?? ""} ${u.school ?? ""} ${u.programme ?? ""} ${(u.focusSubjects ?? []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 30)
      .map((u) => ({
        uid: u._id,
        displayName: u.displayName ?? u.name ?? "Student",
        school: u.school ?? "SHS Ghana",
        formLevel: u.formLevel ?? "SHS 3",
        programme: u.programme ?? "General Science",
        focusSubjects: u.focusSubjects ?? [],
        avatarColor: u.avatarColor ?? "#B44722",
        isOnline: Boolean(u.lastSeenAt && now - u.lastSeenAt < 5 * 60 * 1000),
      }));
  },
});
