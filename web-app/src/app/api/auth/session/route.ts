import { bridge } from "@/lib/server/trial";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  clearSessionCookie,
  createSessionCookieValue,
  getGoogleOAuthConfig,
  readVerifiedSession,
  shouldRenew,
} from "@/lib/auth-server";
import { dbReady } from "@/lib/server/db";
import { aiReady } from "@/lib/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = readVerifiedSession(req);
  const res = NextResponse.json({
    session: session && {
      uid: session.uid,
      email: session.email,
      name: session.name,
      picture: session.picture,
      provider: session.provider,
    },
    google: getGoogleOAuthConfig(req).configured,
    accounts: dbReady,
    ai: aiReady(),
    bridge,
  });
  if (session && shouldRenew(session)) {
    const { iat: _iat, exp: _exp, ...identity } = session;
    attachSessionCookie(res, createSessionCookieValue(identity));
  }
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
