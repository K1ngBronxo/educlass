import "server-only";
import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";

export interface WireRecord {
  key: string;
  data: string;
  updatedAt: number;
  deleted: boolean;
}

const url = (process.env.NEXT_PUBLIC_CONVEX_URL || process.env.CONVEX_URL || "").trim();
const secret = (process.env.BACKEND_SECRET || "").trim();

/** Accounts and sync work only when both the Convex URL and the shared secret are set. */
export const dbReady = /^https?:\/\//.test(url) && !url.includes("your-deployment") && secret.length >= 24;

const client = dbReady ? new ConvexHttpClient(url) : null;
const api = anyApi.backend;

function db(): ConvexHttpClient {
  if (!client) throw new Error("Database is not configured");
  return client;
}

export function accountByEmail(email: string): Promise<{ uid: string; passwordHash: string } | null> {
  return db().query(api.accountByEmail, { secret, email });
}

export function createAccount(account: { email: string; uid: string; passwordHash: string }): Promise<boolean> {
  return db().mutation(api.createAccount, { secret, ...account });
}

export function pushRecords(uid: string, changes: WireRecord[]): Promise<null> {
  return db().mutation(api.push, { secret, uid, changes });
}

export async function pullRecords(uid: string, since: number, onlyKey?: string) {
  const records: (WireRecord & { syncedAt: number })[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 100; page++) {
    const res: { records: typeof records; cursor: string; done: boolean } = await db().query(api.pull, {
      secret,
      uid,
      since,
      cursor,
    });
    if (onlyKey) {
      const match = res.records.find(record => record.key === onlyKey);
      if (match) return [match];
    } else records.push(...res.records);
    if (res.done) break;
    cursor = res.cursor;
  }
  return records;
}

const buckets = new Map<string, { start: number; count: number }>();

/**
 * Returns false once `key` has been used `limit` times in the window.
 * Shared across servers when the database is on, per server otherwise.
 */
export async function allow(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (dbReady) return db().mutation(api.hit, { secret, key, limit, windowMs });
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (now - b.start > windowMs) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || now - b.start >= windowMs) {
    buckets.set(key, { start: now, count: 1 });
    return true;
  }
  return ++b.count <= limit;
}

export function trial(uid: string): Promise<{expires: number; ciphertext: string} | null> {
  return db().query(api.trial, { secret, uid });
}

export function changeTrial(uid: string, ciphertext: string): Promise<boolean> {
  return db().mutation(api.changeTrial, { secret, uid, ciphertext });
}

export function callTogether(
  kind: "query" | "mutation",
  name: string,
  args: Record<string, unknown>,
  on: "together" | "files" | "schools" | "family" | "campus" | "connect" | "account" = "together",
): Promise<unknown> {
  const fn = anyApi[on][name];
  return kind === "query" ? db().query(fn, { secret, ...args }) : db().mutation(fn, { secret, ...args });
}

/** False for a sign-in older than the deletion of its account. */
export async function stillOpen(session: { uid: string; iat: number }): Promise<boolean> {
  if (!dbReady) return true;
  const at = (await callTogether("query", "closedAt", { uid: session.uid }, "account")) as number;
  return (session.iat + 1) * 1000 > at;
}
