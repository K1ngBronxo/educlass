import { NextRequest, NextResponse } from "next/server";
import { readVerifiedSession } from "@/lib/auth-server";
import { dbReady } from "@/lib/server/db";
import { errorResponse } from "@/lib/server/request";
import { together } from "@/lib/server/together";

export const runtime = "nodejs";

/** Friends, groups, classes and live quizzes. */
export async function POST(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!session) return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  if (!dbReady) return NextResponse.json({ error: "This is not switched on yet." }, { status: 503 });
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    return NextResponse.json({ data: await together(session.uid, session.provider === "guest", body) });
  } catch (err) {
    return errorResponse(err);
  }
}
