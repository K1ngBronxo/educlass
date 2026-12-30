import { isBridgeOn, isTrialExempt, trialStatus, type TrialState } from "@/lib/server/trial";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  clearSessionCookie,
  createSessionCookieValue,
  getGoogleOAuthConfig,
  readVerifiedSession,
  shouldRenew,
} from "@/lib/auth-server";
import { callTogether, dbReady, stillOpen, trial } from "@/lib/server/db";
import { isOwner } from "@/lib/server/owner";
import { aiReady } from "@/lib/server/gemini";
import type { Role } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let session = readVerifiedSession(req);
  const renew = Boolean(session && shouldRenew(session));
  // Verify signed-in accounts are still open (fail open only on transient DB unreachable errors).
  const gone = Boolean(session && session.provider !== "guest" && dbReady && !(await stillOpen(session).catch(() => true)));
  if (gone) session = null;

  const bridgeOn = isBridgeOn();
  const trialExempt = isTrialExempt(session);
  let trialState: TrialState = "off";
  if (bridgeOn && session) {
    if (trialExempt) trialState = "exempt";
    else if (session.provider !== "google") trialState = "google_required";
    else if (dbReady) trialState = trialStatus(await trial(session.uid).catch(() => null));
    else trialState = "new";
  }

  let username = "";
  let usernameRequired = false;
  let usernameDuplicate = false;
  let serverRole: Role | null = null;
  if (session && session.provider !== "guest" && dbReady) {
    const tag = (await callTogether("query", "myTag", { uid: session.uid, owner: isOwner(session) }, "connect").catch(
      () => null,
    )) as { handle?: string; required?: boolean; duplicate?: boolean; role?: Role | null } | null;
    if (tag) {
      username = tag.handle ?? "";
      usernameRequired = Boolean(tag.required);
      usernameDuplicate = Boolean(tag.duplicate);
      serverRole = tag.role ?? null;
    }
  }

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
    owner: isOwner(session),
    ai: aiReady(),
    bridge: bridgeOn,
    trialExempt,
    trialStatus: trialState,
    username,
    usernameRequired,
    usernameDuplicate,
    serverRole,
  });
  if (gone) clearSessionCookie(res);
  if (session && renew) {
    const { iat: _iat, exp: _exp, ...identity } = session;
    attachSessionCookie(res, createSessionCookieValue(identity));
  }
  return res;
}

export async function DELETE(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
