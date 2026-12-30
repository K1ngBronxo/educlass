import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, clearSessionCookie, readVerifiedSession, verifyPasswordScrypt } from "@/lib/auth-server";
import { accountByEmail, allow, callTogether, dbReady } from "@/lib/server/db";
import { errorResponse } from "@/lib/server/request";

export const runtime = "nodejs";
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Deletes the signed-in person's account and everything in it. */
export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("Cross-origin request blocked.", 403);
  const session = readVerifiedSession(req);
  if (!session) return fail("Sign in again to continue.", 401);
  if (!dbReady || session.provider === "guest") return fail("There is no account to delete.", 400);
  const { uid, email } = session;
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as { password?: unknown; sure?: unknown };
    if (body.sure !== true) return fail("Confirm that you want to delete your account.", 400);
    if (!(await allow(`delete:${uid}`, 10, 15 * 60_000))) return fail("Too many tries. Wait 15 minutes, then try again.", 429);
    if (session.provider === "email") {
      const account = await accountByEmail(email.toLowerCase());
      // No row means an earlier deletion got that far, so let it finish.
      if (account && !verifyPasswordScrypt(String(body.password ?? "").slice(0, 200), account.passwordHash))
        return fail("That password is not right.", 403);
    }
    const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const until = Date.now() + 50_000;
    for (;;) {
      const code = `G-${Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join("")}`;
      if (await callTogether("mutation", "erase", { uid, email: email.toLowerCase(), code }, "account")) break;
      if (Date.now() > until) return fail("There is a lot to delete and it is not finished. Press delete again to carry on.", 503);
    }
    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
