import { v } from "convex/values";
import { internalMutationGeneric } from "convex/server";
import { assertServer, mutation, query, type Read, type Write } from "./shared";
import { chatSpace, removeDirect, who, enter, person, stop, linkFrom, HOUR } from "./common";
const day = 24 * HOUR;
export const myTag = query({
  args: { ...who, owner: v.boolean() },
  handler: async (ctx, { uid, secret, owner }) => {
    assertServer(secret);
    return { handle: (await person(ctx, uid))?.handle ?? "", owner };
  },
});
export const claimTag = mutation({
  args: { ...who, handle: v.string() },
  handler: async (ctx, { secret, uid, handle }) => {
    assertServer(secret);
    const tag = handle.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z][a-z0-9_.]{2,18}[a-z0-9]$/.test(tag) || /^(admin|support|educlass|moderator|official)/.test(tag))
      throw stop("Use 4–20 characters, starting with a letter and ending with a letter or digit.");
    const me = await person(ctx, uid);
    if (!me || me.suspended) throw stop("Sign in to set up your profile.");
    if (me.handle && me.handle !== tag) throw stop("Your username is already set.");
    const used = await ctx.db
      .query("people")
      .withIndex("by_handle", (q) => q.eq("handle", tag))
      .unique();
    if (used && used.uid !== uid) throw stop("That username is taken.");
    await ctx.db.patch(me._id, { handle: tag });
    return tag;
  },
});
async function band(ctx: Read, uid: string) {
  const p = await person(ctx, uid);
  const row = await ctx.db
    .query("records")
    .withIndex("by_uid_key", (q) => q.eq("uid", uid).eq("key", "profile:me"))
    .first();
  if (!p || p.suspended || !row || row.deleted) return "";
  try {
    const { age, role } = JSON.parse(row.data);
    return role === "student" && Number.isInteger(age) && age >= 13 ? (age >= 18 ? "adult" : "teen") : "";
  } catch {
    return "";
  }
}
async function pair(ctx: Read, uid: string, other: string) {
  const a = await linkFrom(ctx, uid, other),
    b = await linkFrom(ctx, other, uid);
  if (uid === other || a?.state === "blocked" || b?.state === "blocked" || !(a?.state === "friends" || b?.state === "friends"))
    throw stop("Only accepted friends can chat.");
  const x = await band(ctx, uid);
  if (!x || x !== (await band(ctx, other)))
    throw stop("Study chat is for students aged 13+ in the same age band (13–17 or 18+). Both students need a synced age.");
  return JSON.stringify([uid, other].sort());
}
export const thread = query({
  args: { ...who, other: v.string(), before: v.number() },
  handler: async (ctx, { secret, uid, other, before }) => {
    assertServer(secret);
    const id = await pair(ctx, uid, other);
    const rows = await ctx.db
      .query("direct")
      .withIndex("pair", (q) =>
        q
          .eq("pair", id)
          .gt("_creationTime", Date.now() - 30 * day)
          .lt("_creationTime", before || Date.now() + 1000),
      )
      .order("desc")
      .take(21);
    return {
      cursor: rows[19]?._creationTime ?? 0,
      more: rows.length > 20,
      rows: rows
        .slice(0, 20)
        .reverse()
        .filter((r) => r.expires > Date.now())
        .map((r) => ({
          id: r._id,
          mine: r.from === uid,
          at: r._creationTime,
          subject: r.subject,
          text: r.reported ? "Reported for review" : r.text,
          mime: r.reported ? "" : (r.mime ?? ""),
          reported: !!r.reported,
        })),
    };
  },
});
export const markRead = mutation({
  args: { ...who, other: v.string(), latest: v.id("direct") },
  handler: async (ctx, { secret, uid, other, latest }) => {
    assertServer(secret);
    const id = await pair(ctx, uid, other);
    const last = await ctx.db
      .query("direct")
      .withIndex("pair", (q) => q.eq("pair", id))
      .order("desc")
      .first();
    if (last?._id !== latest || last.to !== uid) return;
    const friendship = (await linkFrom(ctx, uid, other)) ?? (await linkFrom(ctx, other, uid));
    if (friendship?.unreadFor === uid) await ctx.db.patch(friendship._id, { unreadFor: undefined, unreadUntil: undefined });
  },
});
export const uploadSlot = mutation({
  args: { ...who, other: v.string() },
  handler: async (ctx, { secret, uid, other }) => {
    assertServer(secret);
    await pair(ctx, uid, other);
    return ctx.storage.generateUploadUrl();
  },
});
export const sendDirect = mutation({
  args: {
    ...who,
    other: v.string(),
    subject: v.string(),
    text: v.string(),
    media: v.optional(v.id("_storage")),
    mime: v.optional(v.string()),
  },
  handler: async (ctx, { secret, uid, other, text, subject, media, mime }) => {
    assertServer(secret);
    const id = await pair(ctx, uid, other);
    if (!text.trim() || text.length > 1000 || !subject || subject.length > 60)
      throw stop("Choose a subject and write up to 1,000 characters.");
    if (/(?:https?:|www\.|\b(?:whatsapp|telegram|snapchat)\b|(?:\d[ .-]*){9})/i.test(text))
      throw stop("Keep links and personal contact details out of study chat.");
    const sender = await person(ctx, uid);
    if (!sender) throw stop("Sign in again.");
    const start = Math.floor(Date.now() / day);
    const usage = sender.chatUsage?.start === start ? sender.chatUsage : { start, count: 0, files: 0, bytes: 0 };
    if (usage.count >= 100 || (media && usage.files >= 10)) throw stop("Daily limit reached. Try again tomorrow.");
    let bytes = 0;
    if (media) {
      const file = await ctx.db.system.get("_storage", media);
      if (
        !file ||
        file.size > (mime === "image/jpeg" ? 300000 : 4000000) ||
        file.contentType !== mime ||
        file._creationTime < Date.now() - 120000
      )
        throw stop("Invalid upload.");
      if (
        !mime ||
        !["image/jpeg", "audio/mp4", "video/mp4", "audio/webm", "video/webm"].includes(mime) ||
        (await ctx.db
          .query("direct")
          .withIndex("storage", (q) => q.eq("media", media))
          .first())
      )
        throw stop("Invalid file.");
      bytes = file.size;
      if (usage.bytes + bytes > 10000000) throw stop("Your daily media allowance is 10 MB.");
      await chatSpace(ctx, bytes);
    }
    await ctx.db.patch(sender._id, {
      chatUsage: { start, count: usage.count + 1, files: usage.files + Number(!!media), bytes: usage.bytes + bytes },
    });
    const friendship = (await linkFrom(ctx, uid, other)) ?? (await linkFrom(ctx, other, uid));
    if (friendship) await ctx.db.patch(friendship._id, { unreadFor: other, unreadUntil: Date.now() + (media ? 7 : 30) * day });
    await ctx.db.insert("direct", {
      bytes,
      from: uid,
      to: other,
      pair: id,
      text,
      subject,
      media,
      mime,
      expires: Date.now() + (media ? 7 : 30) * day,
    });
  },
});
export const mediaLink = query({
  args: { ...who, owner: v.optional(v.boolean()), message: v.id("direct") },
  handler: async (ctx, { secret, uid, message, owner }) => {
    assertServer(secret);
    const m = await ctx.db.get(message);
    if (owner && m?.reported && m.media && m.expires > Date.now()) return ctx.storage.getUrl(m.media);
    if (!m?.media || m.reported || m.expires <= Date.now() || ![m.from, m.to].includes(uid)) throw stop("File unavailable.");
    await pair(ctx, uid, m.from === uid ? m.to : m.from);
    return ctx.storage.getUrl(m.media);
  },
});
export const flagDirect = mutation({
  args: { ...who, owner: v.optional(v.boolean()), message: v.id("direct") },
  handler: async (ctx, { secret, uid, message, owner }) => {
    assertServer(secret);
    const row = await ctx.db.get(message);
    if (row?.to !== uid) throw stop("Message unavailable.");
    await ctx.db.patch(message, { reported: true });
  },
});
export const flags = query({
  args: { ...who, owner: v.boolean() },
  handler: async (ctx, { secret, owner }) => {
    assertServer(secret);
    if (!owner) throw stop("Owner only");
    return (
      await ctx.db
        .query("direct")
        .withIndex("reports", (q) => q.eq("reported", true))
        .take(50)
    ).map((m) => ({ id: m._id, text: m.text, mime: m.mime ?? "" }));
  },
});
export const resolveFlag = mutation({
  args: { ...who, owner: v.boolean(), message: v.id("direct"), suspend: v.boolean() },
  handler: async (ctx, { secret, owner, message, suspend }) => {
    assertServer(secret);
    if (!owner) throw stop("Owner only");
    const row = await ctx.db.get(message);
    if (!row?.reported) return;
    const p = await person(ctx, row.from);
    if (suspend && p) await ctx.db.patch(p._id, { suspended: true });
    await removeDirect(ctx, row);
  },
});
export const expire = internalMutationGeneric({
  args: {},
  handler: async (raw) => {
    const ctx = raw as unknown as Write;
    for (const r of await ctx.db
      .query("direct")
      .withIndex("expiry", (q) => q.lte("expires", Date.now()))
      .take(200)) {
      await removeDirect(ctx, r);
    }
  },
});
export const room = query({
  args: { ...who, group: v.string() },
  handler: async (ctx, { secret, uid, group }) => {
    assertServer(secret);
    const g = (await enter(ctx, group, uid)).group;
    const r = await ctx.db
      .query("rooms")
      .withIndex("by_group", (q) => q.eq("group", g._id))
      .unique();
    return { ...r, revision: r?.revision ?? 0, now: Date.now() };
  },
});
export const updateRoom = mutation({
  args: {
    ...who,
    group: v.string(),
    revision: v.number(),
    notes: v.string(),
    book: v.string(),
    page: v.number(),
    minutes: v.number(),
    drawing: v.string(),
  },
  handler: async (ctx, { secret, uid, group, revision, minutes, ...fields }) => {
    assertServer(secret);
    const { group: g, me } = await enter(ctx, group, uid);
    if (me.parentRole || (g.teacher && !me.admin)) throw stop("Only lesson hosts can edit here.");
    const row = await ctx.db
      .query("rooms")
      .withIndex("by_group", (q) => q.eq("group", g._id))
      .unique();
    if ((row?.revision ?? 0) !== revision) throw stop("Someone updated this room. Reload their work before editing.");
    if (!/^[ML0-9 -]*$/.test(fields.drawing)) throw stop("Invalid board.");
    if (
      ![0, 15, 25, 45, -1].includes(minutes) ||
      fields.page < 1 ||
      !Number.isInteger(fields.page) ||
      fields.drawing.length > 30000
    )
      throw stop("Check the page and board size.");
    const data = {
      ...fields,
      editor: uid,
      revision: revision + 1,
      group: g._id,
      until: minutes === 0 ? (row?.until ?? 0) : minutes < 0 ? 0 : Date.now() + minutes * 60000,
    };
    if (row) await ctx.db.replace(row._id, data);
    else await ctx.db.insert("rooms", data);
  },
});
