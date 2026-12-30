import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, readVerifiedSession } from "@/lib/auth-server";
import { changeTrial, dbReady, trial } from "@/lib/server/db";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

// Old Google Cloud callbacks can still arrive from a tab opened before the migration.
// Never exchange the code or return the user to the Cloud consent screen.
export function GET(req: NextRequest) {
  const response = req.nextUrl.search
    ? NextResponse.redirect(new URL(readVerifiedSession(req) ? "/app" : "/auth", req.nextUrl.origin), { status: 303, headers })
    : NextResponse.json({ status: "off" }, { headers });
  for (const name of ["trial_state", "trial_access"])
    response.cookies.set(name, "", { path: "/api/trial", maxAge: 0, httpOnly: true });
  return response;
}

// Older clients may still request early erasure of a previously issued key.
export async function POST(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!session || !assertSameOrigin(req)) return NextResponse.json({}, { status: 403, headers });
  const body = await req.json().catch(() => null);
  if (body?.action !== "end")
    return NextResponse.json({ error: "Cloud setup has ended. Reload EduClass to continue." }, { status: 410, headers });
  if (dbReady && (await trial(session.uid))?.ciphertext) await changeTrial(session.uid, "");
  return NextResponse.json({ status: "ended" }, { headers });
}
