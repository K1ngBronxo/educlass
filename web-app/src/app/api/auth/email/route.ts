import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkRateLimit,
  createSessionCookieValue,
  deriveDeterministicUid,
  getClientIp,
} from "@/lib/auth-server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`email-auth:${ip}`, 15, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Try again in 15 minutes." },
      { status: 429 },
    );
  }

  try {
    const body = (await req.json()) as {
      mode?: "signin" | "signup";
      email?: string;
      password?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid student email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters for account security." },
        { status: 400 },
      );
    }

    const uid = deriveDeterministicUid("email", email);
    const token = createSessionCookieValue({
      uid,
      email,
      name: "",
      provider: "email",
    });

    const res = NextResponse.json({
      ok: true,
      uid,
      email,
      provider: "email",
    });
    attachSessionCookie(res, token);
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
