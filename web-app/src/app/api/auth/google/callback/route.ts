import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  createSessionCookieValue,
  deriveDeterministicUid,
  getGoogleOAuthConfig,
  OAUTH_STATE_COOKIE_NAME,
  verifyPayload,
} from "@/lib/auth-server";

export const runtime = "nodejs";

interface OAuthStateCookie {
  state: string;
  verifier: string;
  exp: number;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export async function GET(req: NextRequest) {
  const cfg = getGoogleOAuthConfig(req);
  const code = req.nextUrl.searchParams.get("code");
  const returnedState = req.nextUrl.searchParams.get("state");
  const oauthErr = req.nextUrl.searchParams.get("error");

  if (oauthErr || !code || !returnedState) {
    return NextResponse.redirect(new URL("/auth?error=google_cancelled", cfg.origin));
  }

  const stored = verifyPayload<OAuthStateCookie>(
    req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value,
  );
  const now = Math.floor(Date.now() / 1000);
  if (!stored || stored.exp < now) {
    return NextResponse.redirect(new URL("/auth?error=state_expired", cfg.origin));
  }

  const s1 = Buffer.from(stored.state);
  const s2 = Buffer.from(returnedState);
  if (s1.length !== s2.length || !crypto.timingSafeEqual(s1, s2)) {
    return NextResponse.redirect(new URL("/auth?error=state_mismatch", cfg.origin));
  }

  try {
    // Exchange authorization code + PKCE verifier for Google tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: "authorization_code",
        code_verifier: stored.verifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/auth?error=token_exchange_failed", cfg.origin));
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL("/auth?error=missing_access_token", cfg.origin));
    }

    // Fetch verified OpenID Connect userinfo
    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/auth?error=userinfo_failed", cfg.origin));
    }

    const profile = (await userRes.json()) as GoogleUserInfo;
    if (!profile.sub || !profile.email || profile.email_verified !== true) {
      return NextResponse.redirect(new URL("/auth?error=unverified_google_email", cfg.origin));
    }

    const uid = deriveDeterministicUid("google", profile.sub);
    const sessionToken = createSessionCookieValue({
      uid,
      email: profile.email.toLowerCase(),
      name: profile.name?.trim() || profile.email.split("@")[0],
      picture: profile.picture,
      provider: "google",
    });

    const res = NextResponse.redirect(new URL("/app?signedIn=google", cfg.origin), { status: 303, headers: { "Cache-Control": "no-store" } });
    attachSessionCookie(res, sessionToken);
    res.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch {
    return NextResponse.redirect(new URL("/auth?error=google_network_error", cfg.origin));
  }
}
