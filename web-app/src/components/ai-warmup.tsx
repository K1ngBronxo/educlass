"use client";

import { useEffect } from "react";
import { conserveData } from "@/lib/connection";
import { preloadBloodWasm } from "@/lib/blood-wasm";

const WARM_INTERVAL_MS = 3.5 * 60_000;
const ROUTES = ["/api/warmup", "/api/ai", "/api/exams", "/api/tutor"] as const;

/**
 * Silently keeps Vercel AI route lambdas & TLS sockets warm while the student is active
 * in EduClass (zero Gemini token/quota usage) and preloads the Blood WASM accelerator.
 */
export function AIWarmupPinger() {
  useEffect(() => {
    const idle = setTimeout(() => { if (!conserveData()) void preloadBloodWasm(); }, 350);
    let lastPing = 0;
    const pingAll = () => {
      if (conserveData() || document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastPing < 60_000) return;
      lastPing = now;
      for (const url of ROUTES) {
        void fetch(url, { method: "GET", cache: "no-store", priority: "low" as RequestPriority }).catch(() => {});
      }
    };

    const initial = setTimeout(pingAll, 900);
    const interval = setInterval(pingAll, WARM_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastPing >= WARM_INTERVAL_MS) {
        pingAll();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(idle);
      clearTimeout(initial);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
