import { NextResponse } from "next/server";
import { FEEDS, mix, readFeed } from "@/lib/news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const HALF_HOUR = 1800;

/** Headlines from Ghanaian newsrooms. We show the title and send the student to the publisher for the story. */
export async function GET() {
  const found = await Promise.allSettled(
    FEEDS.map(async ({ url, source, host }) => {
      const res = await fetch(url, {
        headers: { Accept: "application/rss+xml, application/xml" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: HALF_HOUR },
      });
      if (!res.ok) throw new Error(`${source} answered ${res.status}`);
      return readFeed(await res.text(), source, host);
    }),
  );
  for (const f of found) if (f.status === "rejected") console.error("News feed failed:", String(f.reason));
  const stories = mix(found.flatMap((f) => (f.status === "fulfilled" ? f.value : [])), Date.now());
  if (!stories.length) return NextResponse.json({ error: "The news did not load. Try again in a moment." }, { status: 502 });
  return NextResponse.json({ stories }, { headers: { "Cache-Control": `public, s-maxage=${HALF_HOUR}, stale-while-revalidate=86400` } });
}
