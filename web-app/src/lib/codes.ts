export type CodeKind = "friend" | "group" | "quiz" | "school" | "family";

const LETTER: Record<string, CodeKind> = { F: "friend", G: "group", S: "school", P: "family" };

/** One box takes every code: F- is a person, G- is a group, S- is a school, P- links a parent, six digits is a live quiz. */
export function readCode(raw: string): { kind: CodeKind; code: string } | null {
  if(/^@[a-z][a-z0-9_.]{2,18}[a-z0-9]$/i.test(raw.trim()))return {kind:"friend",code:raw.trim().toLowerCase()};
  const text = raw.trim().toUpperCase().replace(/[\s-]+/g, "");
  if (/^\d{6}$/.test(text)) return { kind: "quiz", code: text };
  const match = /^([FGSP])([A-HJKMNP-Z2-9]{8})$/.exec(text);
  return match ? { kind: LETTER[match[1]], code: `${match[1]}-${match[2]}` } : null;
}

const ROOMS = ["meet.google.com", "zoom.us", "teams.microsoft.com", "teams.live.com"];

/** A class can only point to a video room we know, so a group cannot be used to send students anywhere. */
export function classLink(raw: string): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    const known = ROOMS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
    return known && url.protocol === "https:" && !url.username && !url.port && url.pathname.length > 1 ? url.href : null;
  } catch {
    return null;
  }
}
