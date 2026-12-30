import { NextRequest, NextResponse } from "next/server";
import { readVerifiedSession } from "@/lib/auth-server";
import { FILE_KINDS } from "@/lib/file-kinds";
import { allow, callTogether, dbReady, stillOpen } from "@/lib/server/db";
import { errorResponse } from "@/lib/server/request";

export const runtime = "nodejs";

/** Sends the original, after checking this person may still have it. The storage address is never given out. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = readVerifiedSession(req);
  if (!session) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  if (!dbReady || session.provider === "guest") return NextResponse.json({ error: "Sign in to open files." }, { status: 403 });
  if (!(await stillOpen(session)))
    return NextResponse.json({ error: "This account was deleted. Sign in again to start fresh." }, { status: 401 });
  const { id } = await params;
  try {
    if (!(await allow(`download:${session.uid}`, 200, 600_000)))
      return NextResponse.json({ error: "That is a lot of downloads. Wait ten minutes, then try again." }, { status: 429 });
    const file = (await callTogether("query", "open", { uid: session.uid, id: id.slice(0, 60) }, "files")) as {
      url: string;
      name: string;
      kind: string;
      size: number;
    } | null;
    const res = file && (await fetch(file.url, { cache: "no-store" }));
    if (!file || !res?.ok || !res.body)
      return NextResponse.json({ error: "This file is no longer here, or you cannot open it." }, { status: 404 });
    const kind = FILE_KINDS[file.kind];
    const inline = req.nextUrl.searchParams.has("view") && kind?.view === "image";
    const plain = file.name.replace(/[^\x20-\x7e]|["\\]/g, "_");
    return new Response(res.body, {
      headers: {
        "Content-Type": kind?.mime ?? "application/octet-stream",
        "Content-Length": String(file.size),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
