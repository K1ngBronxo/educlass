import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { action, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";

export const listMessages = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("aiMessages")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("asc")
      .collect();
  },
});

export const clearMessages = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const rows = await ctx.db
      .query("aiMessages")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const row of rows) {
      await ctx.db.delete(row._id);
    }
  },
});

export const recordMessageInternal = internalMutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("aiMessages", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const askEduClassAi = action({
  args: {
    prompt: v.string(),
    mode: v.union(
      v.literal("chat"),
      v.literal("study_guide"),
      v.literal("flashcards"),
      v.literal("practice_quiz"),
    ),
    sourceBlocks: v.array(
      v.object({
        title: v.string(),
        subject: v.string(),
        content: v.string(),
      }),
    ),
    studentContext: v.object({
      name: v.string(),
      school: v.string(),
      formLevel: v.string(),
      programme: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.runMutation(internal.ai.recordMessageInternal, {
      userId,
      role: "user",
      mode: args.mode,
      text: args.prompt.trim(),
      citations: [],
    });

    const citations = args.sourceBlocks.map((s) => `${s.subject} · ${s.title}`);
    const apiKey = process.env.GEMINI_API_KEY;

    let replyText = "";
    if (apiKey) {
      const { GoogleGenAI } = await import("@google/genai");
      const client = new GoogleGenAI({ apiKey });

      const modeDirectives: Record<typeof args.mode, string> = {
        chat: "Answer clearly, step-by-step, citing the active study sources by title.",
        study_guide:
          "Produce a structured WASSCE Study Guide with Key Concepts, Must-Know Formulas/Definitions, and WAEC Examiner Pitfalls based strictly on the sources.",
        flashcards:
          "Generate 5 crisp Q&A Flashcards strictly from the active study sources formatted as Q1/A1 through Q5/A5.",
        practice_quiz:
          "Generate 4 WASSCE-style multiple choice questions (A-D) with an Answer Key and brief marking-scheme explanations at the end.",
      };

      const contextText = args.sourceBlocks
        .map((b, i) => `[Source ${i + 1}: ${b.title} (${b.subject})]\n${b.content}`)
        .join("\n\n");

      const interaction = await client.interactions.create({
        model: "gemini-helium",
        system_instruction:
          `You are EduClass AI, a calm, crystal-clear NotebookLM study tutor for Ghanaian Senior High School students preparing for WASSCE. ` +
          `Student: ${args.studentContext.name} (${args.studentContext.formLevel}, ${args.studentContext.programme}, ${args.studentContext.school}). ` +
          `${modeDirectives[args.mode]} Never invent facts outside the sources when citing them.`,
        input: `ACTIVE NOTEBOOK SOURCES:\n${contextText || "No sources selected yet."}\n\nSTUDENT REQUEST:\n${args.prompt}`,
      });

      replyText =
        interaction.output_text?.trim() ||
        "I reviewed your active sources, but could not generate a response. Please try rephrasing.";
    } else {
      const top = args.sourceBlocks[0];
      replyText = top
        ? `Grounded preview from **${top.title}** (set \`GEMINI_API_KEY\` in Convex env to enable live \`gemini-helium\` responses):\n\n${top.content.slice(0, 620)}`
        : "Select at least one WASSCE PDF or upload your own study note to ground EduClass AI, and set `GEMINI_API_KEY` in Convex to activate live `gemini-helium`.";
    }

    await ctx.runMutation(internal.ai.recordMessageInternal, {
      userId,
      role: "assistant",
      mode: args.mode,
      text: replyText,
      citations,
    });

    return { text: replyText, citations };
  },
});
