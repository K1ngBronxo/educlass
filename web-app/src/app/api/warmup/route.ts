import { NextResponse } from "next/server";
import { aiReady } from "@/lib/server/gemini";
import { dbReady } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let lastPreconnect = 0;

/**
 * Lightweight zero-quota keep-warm ping endpoint.
 * Warms the Vercel Node.js runtime, Convex client module, Gemini SDK import,
 * and DNS/TLS connection to generativelanguage.googleapis.com without spending any Gemini API quota.
 */
export async function GET() {
  const now = Date.now();
  let tlsWarm = false;
  if (now - lastPreconnect > 90_000) {
    lastPreconnect = now;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      await fetch("https://generativelanguage.googleapis.com/", {
        method: "HEAD",
        signal: controller.signal,
        cache: "no-store",
      }).catch(() => {});
      clearTimeout(timer);
      tlsWarm = true;
    } catch {}
  }

  return NextResponse.json(
    { ok: true, ai: aiReady(), db: dbReady, tlsWarm, at: now },
    { headers: { "Cache-Control": "no-store" } },
  );
}
