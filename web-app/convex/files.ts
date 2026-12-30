import { kindFromName } from "../src/lib/file-kinds";
import type { GenericId } from "convex/values";
import { v } from "convex/values";
import { internalMutationGeneric } from "convex/server";
import { dropFile, enter, freeStorage, nameOf, stop, who } from "./common";
import { assertServer, mutation, query, type Read, type Write } from "./shared";

const MB = 1024 * 1024;
export const MAX_FILE = 20 * MB;
const ROOM = { class: 300 * MB, own: 100 * MB };
const MOST = 300;

const inGroup = (ctx: Read, group: GenericId<"groups">) =>
  ctx.db
    .query("files")
    .withIndex("by_group", (q) => q.eq("group", group))
    .take(MOST);
const ownFiles = (ctx: Read, uid: string) =>
  ctx.db
    .query("files")
    .withIndex("by_uid", (q) => q.eq("uid", uid).eq("group", null))
    .take(MOST);
const total = (rows: { size: number }[]) => rows.reduce((n, r) => n + r.size, 0);

/** In a teacher's class only the teacher and admins add files. In a study group everyone can, except parents. */
async function shelf(ctx: Read, id: string, uid: string) {
  const { group, me } = await enter(ctx, id, uid);
  return { group, me, canAdd: group.teacher ? me.admin : !me.parentRole };
}

/** Where this file would go, or a refusal: used both before the upload and after it. */
async function room(ctx: Read, uid: string, group: string, size: number, replacing?: { size: number } | null) {
  if (size > MAX_FILE) throw stop("That file is over 20 MB. Try a smaller one.");
  if (size < 1) throw stop("That file is empty.");
  const place = group ? await shelf(ctx, group, uid) : null;
  if (place && !place.canAdd) throw stop("Only the teacher can add files here.");
  const rows = place ? await inGroup(ctx, place.group._id) : await ownFiles(ctx, uid);
  if (!replacing && rows.length >= MOST) throw stop("There are too many files here. Delete some first.");
  if (total(rows) - (replacing?.size ?? 0) + size > (place ? ROOM.class : ROOM.own))
    throw stop(place ? "This class has used all its file space. Delete some files first." : "Your file space is full. Delete some files first.");
  return place?.group._id ?? null;
}

/** The file, if this person may change it. */
async function mine(ctx: Read, uid: string, id: string) {
  const fid = ctx.db.normalizeId("files", id);
  const row = fid && (await ctx.db.get(fid));
  if (!row) throw stop("That file is no longer there.");
  if (row.group) {
    const { me } = await enter(ctx, row.group, uid);
    if (row.uid !== uid && !me.admin) throw stop("Only the teacher can change this file.");
  } else if (row.uid !== uid) throw stop("That file is no longer there.");
  return row;
}

async function foreignActiveUpload(ctx: Read, uid: string, createdAt: number): Promise<boolean> {
  const now = Date.now();
  const mine = await ctx.db
    .query("uploadIntents")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .take(10);
  if (mine.some((i) => !i.used && i.expiresAt > now && createdAt >= i.createdAt - 5000)) return false;
  // Check if another user actively owns a recent upload slot created right before this storage blob.
  const allRecent = await ctx.db.query("uploadIntents").take(50);
  return allRecent.some(
    (i) => i.uid !== uid && !i.used && i.expiresAt > now && createdAt >= i.createdAt - 5000 && createdAt <= i.expiresAt,
  );
}

export const slot = mutation({
  args: { ...who, group: v.string(), size: v.number(), replace: v.string() },
  handler: async (ctx, { secret, uid, group, size, replace }) => {
    assertServer(secret);
    await room(ctx, uid, group, size, replace ? await mine(ctx, uid, replace) : null);
    const now = Date.now();
    await ctx.db.insert("uploadIntents", { uid, createdAt: now, expiresAt: now + 20 * 60_000, used: false });
    return ctx.storage.generateUploadUrl();
  },
});

/** What just arrived, for the server to check before anyone can open it. */
export const arrived = query({
  args: { ...who, storage: v.string() },
  handler: async (ctx, { secret, uid, storage }) => {
    assertServer(secret);
    const id = ctx.db.system.normalizeId("_storage", storage);
    const meta = id && (await ctx.db.system.get("_storage", id));
    if (!id || !meta) return null;
    if (await foreignActiveUpload(ctx, uid, meta._creationTime)) return null;
    const used = await ctx.db
      .query("files")
      .withIndex("by_storage", (q) => q.eq("storage", id))
      .first();
    if(await ctx.db.query("direct").withIndex("storage",q=>q.eq("media",id)).first())return null;
    return used ? null : { size: meta.size, url: await ctx.storage.getUrl(id) };
  },
});

export const keep = mutation({
  args: {
    ...who,
    storage: v.string(),
    group: v.string(),
    name: v.string(),
    kind: v.string(),
    folder: v.string(),
    replace: v.string(),
  },
  handler: async (ctx, { secret, uid, storage, group, name, kind, folder, replace }) => {
    assertServer(secret);
    const id = ctx.db.system.normalizeId("_storage", storage);
    const meta = id && (await ctx.db.system.get("_storage", id));
    const used =
      id &&
      (await ctx.db
        .query("files")
        .withIndex("by_storage", (q) => q.eq("storage", id))
        .first());
    if (!id || !meta || used || await ctx.db.query("direct").withIndex("storage",q=>q.eq("media",id)).first()) throw stop("That upload did not finish. Try again.");
    if (await foreignActiveUpload(ctx, uid, meta._creationTime)) throw stop("That upload belongs to another account.");
    const old = replace ? await mine(ctx, uid, replace) : null;
    const place = await room(ctx, uid, group, meta.size, old);
    const myIntents = await ctx.db.query("uploadIntents").withIndex("by_uid", (q) => q.eq("uid", uid)).take(10);
    const active = myIntents.find((i) => !i.used && i.expiresAt > Date.now());
    if (active) await ctx.db.patch(active._id, { used: true });
    const file = { storage: id, name, kind, size: meta.size, at: Date.now() };
    if (old) {
      if (old.group !== place) throw stop("That file is no longer there.");
      await ctx.db.patch(old._id, file);
      await freeStorage(ctx, old.storage);
      return old._id;
    }
    return ctx.db.insert("files", { uid, group: place, folder, ...file });
  },
});

/** Throws away an upload that failed its checks. */
export const discard = mutation({
  args: { ...who, storage: v.string() },
  handler: async (ctx, { secret, uid, storage }) => {
    assertServer(secret);
    const id = ctx.db.system.normalizeId("_storage", storage);
    const meta = id && (await ctx.db.system.get("_storage", id));
    if (!id || !meta) return;
    if (await foreignActiveUpload(ctx, uid, meta._creationTime)) return;
    await freeStorage(ctx, id);
  },
});

export const list = query({
  args: { ...who, group: v.string() },
  handler: async (ctx, { secret, uid, group }) => {
    assertServer(secret);
    const place = group ? await shelf(ctx, group, uid) : null;
    const rows = place ? await inGroup(ctx, place.group._id) : await ownFiles(ctx, uid);
    const names = new Map<string, string>();
    for (const r of rows) if (place && !names.has(r.uid)) names.set(r.uid, await nameOf(ctx, r.uid));
    return {
      canAdd: place ? place.canAdd : true,
      used: total(rows),
      room: place ? ROOM.class : ROOM.own,
      files: rows
        .map((r) => ({
          id: r._id,
          name: r.name,
          kind: r.kind,
          size: r.size,
          folder: r.folder,
          at: r.at,
          by: names.get(r.uid) ?? "",
          canChange: r.uid === uid || !!place?.me.admin,
        }))
        .sort((a, b) => b.at - a.at),
    };
  },
});

/** Members of the group, or the owner. Checked again every time a file is opened. */
async function readable(ctx: Read, uid: string, id: string) {
  const fid = ctx.db.normalizeId("files", id);
  const row = fid && (await ctx.db.get(fid));
  if (!row) return null;
  if (row.group) {
    const g = row.group;
    const member = await ctx.db
      .query("members")
      .withIndex("by_group", (q) => q.eq("group", g).eq("uid", uid))
      .unique();
    return member ? row : null;
  }
  return row.uid === uid ? row : null;
}

export const open = query({
  args: { ...who, id: v.string() },
  handler: async (ctx, { secret, uid, id }) => {
    assertServer(secret);
    const row = await readable(ctx, uid, id);
    const url = row && (await ctx.storage.getUrl(row.storage));
    return row && url ? { url, name: row.name, kind: row.kind, size: row.size } : null;
  },
});

export const change = mutation({
  args: { ...who, id: v.string(), name: v.string(), folder: v.string() },
  handler: async (ctx, { secret, uid, id, name, folder }) => {
    assertServer(secret);
    const row = await mine(ctx, uid, id);
    // Without its ending, a downloaded file would not open.
    const full = !name ? row.name : kindFromName(name) === row.kind ? name : `${name}.${row.kind}`;
    await ctx.db.patch(row._id, { name: full, folder });
  },
});

export const drop = mutation({
  args: { ...who, id: v.string() },
  handler: async (ctx, { secret, uid, id }) => {
    assertServer(secret);
    await dropFile(ctx, (await mine(ctx, uid, id))._id);
  },
});

/** A copy in someone's own library. The bytes are shared, so it costs no extra space on the server. */
export const save = mutation({
  args: { ...who, id: v.string() },
  handler: async (ctx, { secret, uid, id }) => {
    assertServer(secret);
    const row = await readable(ctx, uid, id);
    if (!row) throw stop("That file is no longer there.");
    if (!row.group) return row._id;
    const have = (await ownFiles(ctx, uid)).find((f) => f.storage === row.storage);
    if (have) return have._id;
    await room(ctx, uid, "", row.size);
    const { storage, name, kind, size } = row;
    return ctx.db.insert("files", { uid, group: null, storage, name, kind, size, folder: "", at: Date.now() });
  },
});

/** Uploads that were started and never finished. Nothing stored before this feature existed is touched. */
const SINCE = Date.UTC(2026, 11, 29);
export const sweep = internalMutationGeneric({
  args: {},
  handler: async (raw) => {
    const ctx = raw as unknown as Write;
    const old = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", Math.max(SINCE, Date.now() - 4 * 86_400_000)).lt("_creationTime", Date.now() - 86_400_000))
      .take(500);
    for (const f of old) await freeStorage(ctx, f._id);
  },
});

