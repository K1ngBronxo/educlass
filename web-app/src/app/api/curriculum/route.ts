import type { NextRequest } from "next/server";
import { readVerifiedSession } from "@/lib/auth-server";
import { allow, stillOpen } from "@/lib/server/db";
import { files } from "@/data/curriculum";
import { discover } from "@/lib/portal-index";
import { portal, root } from "@/lib/curriculum";

const TEN_MINUTES = 10 * 60 * 1000;

// PDF.js can request byte ranges. Never accept a host, URL or unlisted file.
const allowed = new Set(files.map((row) => row[3]));
async function additions() {
  const pages = await Promise.all(
    [1, 2, 3].map(async (year) => {
      try {
        const res = await fetch(portal + "year" + year + "/", {
          redirect: "error",
          next: { revalidate: 86400 },
          signal: AbortSignal.timeout(6500),
        });
        if (!res.ok || !res.headers.get("content-type")?.includes("text/html")) return [];
        return discover(await res.text(), year);
      } catch {
        return [];
      }
    }),
  );
  const unique = new Map<string, (typeof files)[number]>();
  for (const row of pages.flat()) unique.set(row[3], row);
  return [...unique.values()];
}
export async function GET(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!session) return new Response(null, { status: 401 });
  if (session.provider !== "guest" && !(await stillOpen(session))) {
    return new Response(null, { status: 401 });
  }
  if (!(await allow(`curriculum:${session.uid}`, 180, TEN_MINUTES))) {
    return new Response(null, { status: 429 });
  }
  if (req.nextUrl.searchParams.has("index"))
    return Response.json(await additions(), {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  const file = req.nextUrl.searchParams.get("file") ?? "";
  if (
    !allowed.has(file) &&
    (!/^20\d\d\/\d\d\/[a-z0-9_.()-]{1,200}\.pdf$/i.test(file) || !(await additions()).some((row) => row[3] === file))
  )
    return new Response(null, { status: 404 });
  const range = req.headers.get("range");
  if (range && !/^bytes=\d{1,12}-\d{0,12}$/.test(range)) return new Response(null, { status: 416 });
  try {
    const response = await fetch(root + file, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(60000)]),
      headers: { "Accept-Encoding": "identity", ...(range ? { range } : {}) },
    });
    if (
      ![200, 206].includes(response.status) ||
      !/^application\/(pdf|octet-stream)\b/i.test(response.headers.get("content-type") ?? "")
    ) {
      await response.body?.cancel();
      return new Response(null, { status: 502 });
    }
    const headers = new Headers({
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });
    for (const key of ["content-length", "accept-ranges", "content-range"]) {
      const val = response.headers.get(key);
      if (val && !response.headers.has("content-encoding")) headers.set(key, val);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return new Response(null, { status: 502 });
  }
}
