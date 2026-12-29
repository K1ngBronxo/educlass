import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getGoogleOAuthConfig,
  readVerifiedSession,
} from "@/lib/auth-server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = readVerifiedSession(req);
  const google = getGoogleOAuthConfig(req);
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
    googleConfigured: google.configured,
    googleCallbackUri: google.redirectUri,
  });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
