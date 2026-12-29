import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "educlass_session";
export const OAUTH_STATE_COOKIE_NAME = "educlass_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 180;
const SESSION_RENEW_AFTER_SECONDS = 60 * 60 * 24;

export type Provider = "google" | "email" | "guest";

export interface VerifiedSession {
  uid: string;
  email: string;
  name: string;
  picture?: string;
  provider: Provider;
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret =
    process.env.AUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET || process.env.AUTH_GOOGLE_SECRET;
  if (secret) return secret;
  // A shared default would let anyone forge a session, so production must set one.
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is not set");
  return "educlass-local-development-only";
}

export function getGoogleOAuthConfig(req: NextRequest) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.AUTH_GOOGLE_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || process.env.AUTH_GOOGLE_SECRET || "").trim();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.SITE_URL?.replace(/\/$/, "") ||
    req.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/google/callback`;
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri,
    origin,
  };
}

function b64urlEncode(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}

function b64urlDecode(str: string): string {
  return Buffer.from(str, "base64url").toString("utf8");
}

export function signPayload(payload: object): string {
  const encoded = b64urlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyPayload<T>(token: string | undefined): T | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return JSON.parse(b64urlDecode(encoded)) as T;
  } catch {
    return null;
  }
}

export function createSessionCookieValue(input: Omit<VerifiedSession, "iat" | "exp">): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: VerifiedSession = {
    ...input,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  return signPayload(payload);
}

export function readVerifiedSession(req: NextRequest): VerifiedSession | null {
  const raw = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifyPayload<VerifiedSession>(raw);
  if (!parsed) return null;
  const now = Math.floor(Date.now() / 1000);
  if (parsed.exp < now) return null;
  return parsed;
}

/** True when the session is valid but old enough to be reissued, so active students stay signed in. */
export function shouldRenew(session: VerifiedSession): boolean {
  return Math.floor(Date.now() / 1000) - session.iat > SESSION_RENEW_AFTER_SECONDS;
}

export function newGuestUid(): string {
  return `usr_guest_${crypto.randomBytes(12).toString("hex")}`;
}

export function attachSessionCookie(res: NextResponse, sessionValue: string) {
  res.cookies.set(SESSION_COOKIE_NAME, sessionValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function deriveDeterministicUid(provider: "google" | "email", uniqueKey: string): string {
  const digest = crypto
    .createHash("sha256")
    .update(`${provider}:${uniqueKey.toLowerCase().trim()}`)
    .digest("hex")
    .slice(0, 14);
  return provider === "google" ? `usr_g_${digest}` : `usr_${digest}`;
}

export function generatePkcePair(): { verifier: string; challenge: string; state: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(24).toString("base64url");
  return { verifier, challenge, state };
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}
