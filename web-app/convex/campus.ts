import { v } from "convex/values";
import { assertServer, mutation, query } from "./shared";
import { schoolOf, who, stop, person } from "./common";
export const campus = query({
  args: { ...who, owner: v.boolean(), scope: v.string() },
  handler: async (ctx, { uid, secret, owner, scope }) => {
    assertServer(secret);
    const school = await schoolOf(ctx, uid);
    const verified = scope.startsWith("School · ")
      ? await ctx.db
          .query("schools")
          .withIndex("by_name", (q) => q.eq("name", scope.slice(9)))
          .filter((q) => q.eq(q.field("state"), "verified"))
          .first()
      : null;
    const rows =
      scope === "Review" && owner
        ? await ctx.db
            .query("bulletins")
            .withIndex("state", (q) => q.eq("approved", false))
            .take(40)
        : await ctx.db
            .query("bulletins")
            .withIndex("board", (q) => q.eq("scope", scope).eq("approved", true))
            .order("desc")
            .take(40);
    return {
      school,
      verified: verified ? { name: verified.name, region: verified.region } : null,
      rows: rows.map((r) => ({
        id: r._id,
        scope: r.scope,
        kind: r.kind,
        text: r.text,
        subject: r.subject,
        at: r._creationTime,
        mine: r.uid === uid,
        answered: r.question,
        helpful: r.likes.length,
        liked: r.likes.includes(uid),
        approved: r.approved,
      })),
    };
  },
});
export const contribute = mutation({
  args: { ...who, scope: v.string(), kind: v.string(), subject: v.string(), text: v.string(), reply: v.string() },
  handler: async (ctx, { uid, secret, scope, kind, subject, text, reply }) => {
    assertServer(secret);
    const me = await person(ctx, uid);
    if (!me || me.suspended || !text.trim() || text.length > 800 || /(https?:|www\.|@|(?:\d[ -]*){9})/i.test(text))
      throw stop("Use study content without links, handles or contact details.");
    const school = await schoolOf(ctx, uid);
    const announcement = kind === "Announcement";
    if (announcement && (!school || scope !== "School · " + school))
      throw stop("Only verified teachers of this school can make announcements.");
    if (scope.startsWith("School · ") && !announcement) {
      const targetSchool = scope.slice(9).trim();
      let profileSchool = "";
      const row = await ctx.db
        .query("records")
        .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", "profile:me"))
        .first();
      if (row && !row.deleted) {
        try {
          profileSchool = String((JSON.parse(row.data) as { school?: unknown }).school ?? "").trim();
        } catch {}
      }
      if (school !== targetSchool && profileSchool !== targetSchool) {
        throw stop("You can only post to your own school's board.");
      }
    }
    const parent = ctx.db.normalizeId("bulletins", reply);
    const original = parent ? await ctx.db.get(parent) : null;
    if (reply && (!original?.approved || original.scope !== scope)) throw stop("Post no longer available.");
    await ctx.db.insert("bulletins", {
      uid,
      scope,
      subject: original?.subject ?? subject,
      text,
      question: original?.text.slice(0, 120) ?? "",
      likes: [],
      kind: reply ? "Answer" : announcement ? "Announcement" : kind === "Note" ? "Note" : "Question",
      approved: announcement,
    });
  },
});
export const bulletinAction = mutation({
  args: { ...who, id: v.id("bulletins"), owner: v.boolean(), op: v.string() },
  handler: async (ctx, { uid, secret, owner, id, op }) => {
    assertServer(secret);
    const r = await ctx.db.get(id);
    if (!r) throw stop("Post missing.");
    if (op === "remove" && (owner || r.uid === uid)) {
      await ctx.db.delete(id);
      return;
    }
    if (op === "approve" && owner) {
      await ctx.db.patch(id, { approved: true });
      return;
    }
    if (op === "helpful" && r.approved && uid !== r.uid && !r.likes.includes(uid) && r.likes.length < 300) {
      await ctx.db.patch(id, { likes: [...r.likes, uid] });
      return;
    }
    throw stop("Action unavailable.");
  },
});
