import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, readVerifiedSession, createSessionCookieValue, getClientIp, newGuestUid } from "@/lib/auth-server";
import { allow } from "@/lib/server/db";

export const runtime = "nodejs";

/** Starts a student without an account. Their work is stored on the device only. */
export async function POST(req: NextRequest) {
  try {
    // A stale onboarding tab must not replace an existing account with a guest.
    if (readVerifiedSession(req)) return NextResponse.json({ ok: true });
    if (!(await allow(`guest:${getClientIp(req)}`, 200, 60 * 60 * 1000))) {
      return NextResponse.json({ error: "Too many new starts from this network. Try again later." }, { status: 429 });
    }
    const res = NextResponse.json({ ok: true });
    attachSessionCookie(
      res,
      createSessionCookieValue({ uid: newGuestUid(), email: "", name: "", provider: "guest" }),
    );
    return res;
  } catch (err) {
    console.error("Guest start failed:", err);
    return NextResponse.json({ error: "We could not start your session. Try again in a moment." }, { status: 500 });
  }
}
