import { NextRequest, NextResponse } from "next/server";
import { ConvexError } from "convex/values";
import { assertSameOrigin, readVerifiedSession } from "@/lib/auth-server";
import { FILE_KINDS, fileName, kindFromName, looksRight, MAX_UPLOAD } from "@/lib/file-kinds";
import { allow, callTogether, dbReady, stillOpen } from "@/lib/server/db";
import { TutorError } from "@/lib/server/gemini";
import { errorResponse, str } from "@/lib/server/request";

export const runtime = "nodejs";

/**
 * Uploading takes two requests. "start" returns an address to send the file to, which works once and
 * goes straight to storage. "finish" checks what arrived and only then puts it where people can see it.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  const session = readVerifiedSession(req);
  if (!session) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  if (!dbReady || session.provider === "guest")
    return NextResponse.json({ error: "Sign in to upload files." }, { status: 403 });
  if (!(await stillOpen(session)))
    return NextResponse.json({ error: "This account was deleted. Sign in again to start fresh." }, { status: 401 });
  const { uid } = session;
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const name = fileName(body.name);
    const kind = kindFromName(name);
    const group = str(body.group, 60);
    const replace = str(body.replace, 60);
    if (!kind) throw new TutorError("Use a PDF, Word, PowerPoint, Excel, photo or text file.", 400);

    if (body.step === "start") {
      const size = Number(body.size);
      if (!Number.isSafeInteger(size) || size < 1) throw new TutorError("That file is empty.", 400);
      if (size > MAX_UPLOAD) throw new TutorError("That file is over 20 MB. Try a smaller one.", 413);
      if (!(await allow(`upload:${uid}`, 40, 600_000)))
        throw new TutorError("That is a lot of files in a short time. Wait ten minutes, then try again.", 429);
      const url = await callTogether("mutation", "slot", { uid, group, size, replace }, "files");
      return NextResponse.json({ url, type: FILE_KINDS[kind].mime });
    }

    const storage = str(body.storage, 80);
    const seen = (await callTogether("query", "arrived", { uid, storage }, "files")) as { size: number; url: string } | null;
    if (!seen) throw new TutorError("That upload did not finish. Try again.", 400);
    const res = await fetch(seen.url, { cache: "no-store" });
    const reader = res.ok ? res.body?.getReader() : undefined;
    const first = (await reader?.read())?.value;
    void reader?.cancel().catch(() => {});
    // Storage being slow to answer says nothing about the file, so it is not thrown away for that.
    if (!first) throw new TutorError("The upload did not finish. Try again.", 502);
    if (seen.size > MAX_UPLOAD || !looksRight(kind, first.slice(0, kind === "pdf" ? 1024 : 512))) {
      await callTogether("mutation", "discard", { uid, storage }, "files");
      throw new TutorError(`This does not look like a real ${FILE_KINDS[kind].name} file. Save it again and try once more.`, 400);
    }
    const id = await callTogether(
      "mutation",
      "keep",
      { uid, storage, group, name, kind, folder: str(body.folder, 40), replace },
      "files",
    );
    return NextResponse.json({ id });
  } catch (err) {
    return errorResponse(err instanceof ConvexError ? new TutorError(String(err.data), 400) : err);
  }
}
