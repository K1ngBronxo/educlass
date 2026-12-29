export interface Story {
  title: string;
  link: string;
  source: string;
  at: number;
  /** About senior high school or its exams */
  shs: boolean;
}

export const FEEDS = [
  { source: "Graphic Online", host: "graphic.com.gh", url: "https://www.graphic.com.gh/news/education.feed?type=rss" },
  { source: "MyJoyOnline", host: "myjoyonline.com", url: "https://www.myjoyonline.com/tag/education/feed/" },
  { source: "Ghana News Agency", host: "gna.org.gh", url: "https://gna.org.gh/education/feed/" },
];

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => {
    const n = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : (NAMED[name] ?? all);
  });

const field = (item: string, tag: string) => {
  const raw = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(item)?.[1] ?? "";
  return decode(raw.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
};

/** Reads headlines out of a feed. Only links back to the publisher's own site are kept. */
export function readFeed(xml: string, source: string, host: string): Story[] {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].flatMap(([item]) => {
    const title = field(item, "title").slice(0, 200);
    const at = Date.parse(field(item, "pubDate"));
    let url: URL;
    try {
      url = new URL(field(item, "link"));
    } catch {
      return [];
    }
    const own = url.hostname === host || url.hostname.endsWith(`.${host}`);
    if (!title || !Number.isFinite(at) || !own || url.protocol !== "https:") return [];
    return [{ title, link: url.href, source, at, shs: /\b(WASSCE|WAEC|SHS|SHTS|GES|CSSPS|NaCCA|TVET|CTVET|NABPTEX|NVTI)\b|senior high|free shs|secondary school|(technical|vocational) (institute|school|training)|no.fees.stress/i.test(title) }];
  });
}

export function mix(stories: Story[], now: number): Story[] {
  const seen = new Set<string>();
  return stories
    .filter((s) => s.at <= now + 3_600_000 && now - s.at < 60 * 86_400_000)
    .sort((a, b) => b.at - a.at)
    .filter((s) => !seen.has(s.title.toLowerCase()) && Boolean(seen.add(s.title.toLowerCase())))
    .slice(0, 60);
}
