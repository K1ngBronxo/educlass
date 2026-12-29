import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  createSessionCookieValue,
  deriveDeterministicUid,
  getClientIp,
  hashPasswordScrypt,
  verifyPasswordScrypt,
} from "@/lib/auth-server";
import { accountByEmail, allow, createAccount, dbReady } from "@/lib/server/db";

export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const WINDOW = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (!dbReady) return fail("Email accounts are not switched on yet. You can start without one.", 503);

  const body = (await req.json().catch(() => null)) as {
    mode?: string;
    email?: unknown;
    password?: unknown;
  } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail("That email address does not look right.", 400);
  }
  if (password.length < 8 || password.length > 200) {
    return fail("Use a password with at least 8 characters.", 400);
  }

  try {
    const allowed =
      (await allow(`login-ip:${getClientIp(req)}`, 300, WINDOW)) && (await allow(`login:${email}`, 10, WINDOW));
    if (!allowed) return fail("Too many tries. Wait 15 minutes, then try again.", 429);

    let uid: string;
    if (body?.mode === "signup") {
      uid = deriveDeterministicUid("email", email);
      const created = await createAccount({ email, uid, passwordHash: hashPasswordScrypt(password) });
      if (!created) return fail("That email already has an account. Sign in instead.", 409);
    } else {
      const account = await accountByEmail(email);
      if (!account || !verifyPasswordScrypt(password, account.passwordHash)) {
        return fail("That email and password do not match.", 401);
      }
      uid = account.uid;
    }

    const res = NextResponse.json({ ok: true });
    attachSessionCookie(res, createSessionCookieValue({ uid, email, name: "", provider: "email" }));
    return res;
  } catch (err) {
    console.error("Email sign-in failed:", err);
    return fail("We could not reach your account. Try again in a moment.", 502);
  }
}
