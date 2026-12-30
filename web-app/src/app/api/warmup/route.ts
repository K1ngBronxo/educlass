import { NextResponse } from "next/server";
import { isBloodWasmReady } from "@/lib/blood-wasm";
import { aiReady } from "@/lib/server/gemini";
import { dbReady } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let lastPreconnect = 0;

/**
 * Lightweight zero-quota keep-warm ping endpoint.
 * Warms the Vercel Node.js runtime, Blood WASM engine, Convex client module, Gemini SDK import,
 * and DNS/TLS connection to generativelanguage.googleapis.com without spending any Gemini API quota.
 */
export async function GET() {
  const now = Date.now();
  const bloodWasm = isBloodWasmReady();
  let tlsWarm = false;
  if (now - lastPreconnect > 90_000) {
    lastPreconnect = now;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("https://generativelanguage.googleapis.com/", {
        method: "HEAD",
        signal: controller.signal,
        cache: "no-store",
      }).catch(() => {});
      clearTimeout(timer);
      tlsWarm = Boolean(response);
    } catch {}
  }

  return NextResponse.json(
    { ok: true, ai: aiReady(), db: dbReady, bloodWasm, tlsWarm, at: now },
    { headers: { "Cache-Control": "no-store" } },
  );
}
