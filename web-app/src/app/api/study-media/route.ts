import { NextRequest } from "next/server";
import { ConvexError } from "convex/values";
import { InvalidMedia, prepareAttachment } from "@/lib/server/study-media";
import { readVerifiedSession } from "@/lib/auth-server";
import { callTogether, allow, stillOpen } from "@/lib/server/db";
import { isOwner } from "@/lib/server/owner";
const fail = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(req: NextRequest) {
  if (process.env.NEXT_PUBLIC_DISABLE_STUDY_CHAT === "true") return fail("Study chat is paused.", 403);
  const session = readVerifiedSession(req);
  if (!session || session.provider === "guest" || !(await stillOpen(session))) return fail("Sign in again.", 401);
  const { uid } = session;
  if (!Number(req.headers.get("content-length")) || Number(req.headers.get("content-length")) > 4200000)
    return fail("Choose a file below 4 MB.");
  try {
    if (!(await allow("chatUpload:" + uid, 10, 86400000))) return fail("Ten uploads per day. Please try tomorrow.", 429);
    const data = await req.formData();
    const f = data.get("file"),
      other = String(data.get("other")),
      text = String(data.get("text") ?? ""),
      subject = String(data.get("subject") ?? "");
    if (
      !(f instanceof File) ||
      !f.size ||
      f.size > 4000000 ||
      !text.trim() ||
      text.length > 1000 ||
      !subject ||
      subject.length > 60
    )
      return fail("Add a subject, caption and file under 4 MB.");
    const blob = await prepareAttachment(f);
    const url = (await callTogether("mutation", "uploadSlot", { uid, other }, "connect")) as string;
    const saved = await fetch(url, { method: "POST", body: blob });
    if (!saved.ok) return fail("Upload failed.", 502);
    const { storageId } = await saved.json();
    try {
      await callTogether("mutation", "sendDirect", { uid, other, text, subject, media: storageId, mime: blob.type }, "connect");
    } catch (error) {
      await callTogether("mutation", "discard", { uid, storage: storageId }, "files");
      throw error;
    }
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof InvalidMedia) return fail(e.message);
    return fail(e instanceof ConvexError ? String(e.data) : "Use a JPEG, PNG, WebP, MP4 or WebM file.");
  }
}
export async function GET(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!session || session.provider === "guest") return fail("Sign in again.", 401);
  try {
    if (process.env.NEXT_PUBLIC_DISABLE_STUDY_CHAT === "true" && !isOwner(session)) return fail("Study chat is paused.", 403);
    const url = (await callTogether(
      "query",
      "mediaLink",
      { uid: session.uid, message: req.nextUrl.searchParams.get("id"), owner: isOwner(session) },
      "connect",
    )) as string;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return fail("File unavailable", 404);
    return new Response(res.body, {
      headers: {
        "Content-Type": res.headers.get("Content-Type") || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private,no-store",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return fail("File unavailable", 404);
  }
}
