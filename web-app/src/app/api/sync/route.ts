import { NextRequest, NextResponse } from "next/server";
import { readVerifiedSession } from "@/lib/auth-server";
import { dbReady, pullRecords, pushRecords, stillOpen, WireRecord } from "@/lib/server/db";

export const runtime = "nodejs";

const MAX_CHANGES = 60;
const MAX_RECORD_BYTES = 900_000; // Convex rows are capped at 1 MiB

function readChanges(raw: unknown): WireRecord[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_CHANGES) return null;
  const now = Date.now();
  const out: WireRecord[] = [];
  for (const c of raw as Partial<WireRecord>[]) {
    if (typeof c?.key !== "string" || !/^[a-z]+:[\w-]{1,80}$/.test(c.key)) return null;
    if (typeof c.data !== "string" || Buffer.byteLength(c.data) > MAX_RECORD_BYTES) return null;
    if (typeof c.updatedAt !== "number" || !Number.isFinite(c.updatedAt)) return null;
    // A phone with a wrong clock must not win every future conflict.
    out.push({ key: c.key, data: c.data, updatedAt: Math.min(c.updatedAt, now), deleted: c.deleted === true });
  }
  return out;
}

export async function POST(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!session) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  if (!dbReady || session.provider === "guest") return NextResponse.json({ enabled: false });

  const body = (await req.json().catch(() => null)) as { changes?: unknown; known?: unknown; since?: unknown } | null;
  const changes = readChanges(body?.changes);
  const since = Number(body?.since ?? 0);
  if (!changes || !Number.isFinite(since)) {
    return NextResponse.json({ error: "That update could not be read." }, { status: 400 });
  }

  try {
    if (!(await stillOpen(session))) return NextResponse.json({ error: "This account was deleted." }, { status: 410 });
    if (changes.length) await pushRecords(session.uid, changes);
    // Suppress only exact versions already acknowledged within this device session.
    const known = new Map<string,number>();
    if (Array.isArray(body?.known)) for (const pair of body.known.slice(0,100)) {
      if (Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1] === "number") known.set(pair[0],pair[1]);
    }
    const records = (await pullRecords(session.uid, since)).filter(r => known.get(r.key) !== r.updatedAt);
    return NextResponse.json({ enabled: true, records });
  } catch (err) {
    console.error("Sync failed:", err);
    return NextResponse.json({ error: "Could not sync just now." }, { status: 502 });
  }
}
