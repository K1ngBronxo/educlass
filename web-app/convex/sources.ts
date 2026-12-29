import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listMySources = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const rows = await ctx.db
      .query("studentSources")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return Promise.all(
      rows.map(async (row) => ({
        ...row,
        fileUrl: row.storageId ? await ctx.storage.getUrl(row.storageId) : null,
      })),
    );
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const createSource = mutation({
  args: {
    subjectId: v.string(),
    title: v.string(),
    kind: v.union(v.literal("pdf_upload"), v.literal("text_note")),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSizeBytes: v.optional(v.number()),
    extractedText: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("studentSources", {
      userId,
      subjectId: args.subjectId,
      title: args.title.trim(),
      kind: args.kind,
      storageId: args.storageId,
      fileName: args.fileName,
      fileSizeBytes: args.fileSizeBytes,
      extractedText: args.extractedText.slice(0, 60000),
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const toggleSourceActive = mutation({
  args: { sourceId: v.id("studentSources") },
  handler: async (ctx, { sourceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const doc = await ctx.db.get(sourceId);
    if (!doc || doc.userId !== userId) throw new Error("Source not found");
    await ctx.db.patch(sourceId, { isActive: !doc.isActive });
  },
});

export const deleteSource = mutation({
  args: { sourceId: v.id("studentSources") },
  handler: async (ctx, { sourceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const doc = await ctx.db.get(sourceId);
    if (!doc || doc.userId !== userId) throw new Error("Source not found");
    if (doc.storageId) {
      await ctx.storage.delete(doc.storageId);
    }
    await ctx.db.delete(sourceId);
  },
});
