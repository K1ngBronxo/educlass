import { NextRequest, NextResponse } from "next/server";
import {
  generatePkcePair,
  getClientIp,
  getGoogleOAuthConfig,
  OAUTH_STATE_COOKIE_NAME,
  signPayload,
} from "@/lib/auth-server";
import { allow } from "@/lib/server/db";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  // Generous on purpose: a whole school lab can share one address.
  if (!(await allow(`oauth:${ip}`, 300, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many sign-in attempts. Please wait a few minutes." }, { status: 429 });
  }

  const cfg = getGoogleOAuthConfig(req);
  if (!cfg.configured) {
    return NextResponse.redirect(new URL("/auth?error=google_not_configured", cfg.origin));
  }

  // Set the PKCE cookie on the host that will receive Google's callback.
  if (req.nextUrl.origin !== new URL(cfg.origin).origin) {
    return NextResponse.redirect(new URL("/api/auth/google", cfg.origin), { headers: { "Cache-Control": "no-store" } });
  }
  const { verifier, challenge, state } = generatePkcePair();

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", cfg.clientId);
  authUrl.searchParams.set("redirect_uri", cfg.redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(authUrl.toString(), { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(
    OAUTH_STATE_COOKIE_NAME,
    signPayload({ state, verifier, exp: Math.floor(Date.now() / 1000) + 600 }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    },
  );
  return res;
}
