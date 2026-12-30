import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, readVerifiedSession, VerifiedSession } from "@/lib/auth-server";
import { subjectById } from "@/lib/subjects";
import { GRADES, NEEDS, ROLES, STYLES, WORRIES } from "@/lib/about";
import type { Feeling, TutorContext } from "@/lib/types";
import { allow, dbReady, stillOpen } from "./db";
import { Photo, TutorError } from "./gemini";

const TEN_MINUTES = 10 * 60 * 1000;

export async function requireStudent(req: NextRequest): Promise<VerifiedSession> {
  const session = readVerifiedSession(req);
  if (!session) throw new TutorError("Sign in again to continue.", 401);
  if (session.provider !== "guest" && dbReady && !(await stillOpen(session))) {
    throw new TutorError("This account was deleted. Sign in again to start fresh.", 401);
  }
  const ip = getClientIp(req);
  if (session.provider === "guest" && !(await allow(`ai-guest-ip:${ip}`, 40, TEN_MINUTES))) {
    throw new TutorError("That is a lot in a short time. Take a ten minute break, then carry on.", 429);
  }
  const ok =
    (await allow(`ai-ip:${ip}`, 1500, TEN_MINUTES)) && (await allow(`ai:${session.uid}`, 60, TEN_MINUTES));
  if (!ok) throw new TutorError("That is a lot in a short time. Take a ten minute break, then carry on.", 429);
  return session;
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof TutorError) return NextResponse.json({ error: err.message }, { status: err.status });
  console.error("Unexpected tutor error:", err instanceof Error ? err.name : "unknown");
  return NextResponse.json({ error: "The tutor couldn’t complete your request. Please try again in a moment." }, { status: 500 });
}

export const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (v && typeof v === "object" && !Array.isArray(v) ? (v as Loose) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const oneOf = <T extends string>(v: unknown, all: readonly { id: T }[]) => all.find((x) => x.id === v)?.id;
const within = (v: unknown, min: number, max: number) =>
  typeof v === "number" && v >= min && v <= max ? Math.round(v) : null;

export function readContext(raw: unknown): TutorContext {
  const c = obj(raw);
  const p = obj(c.profile);
  const subjects = list(p.subjects)
    .map((s) => subjectById(str(s, 40)).id)
    .filter((id, i, all) => id !== "other" && all.indexOf(id) === i)
    .slice(0, 14);
  const feelings: Record<string, Feeling> = {};
  for (const [id, f] of Object.entries(obj(p.feelings))) {
    if (subjects.includes(id) && (f === "hard" || f === "okay" || f === "good")) feelings[id] = f;
  }
  const t = obj(c.topic);
  const m = obj(c.material);
  return {
    profile: {
      name: str(p.name, 60),
      role: oneOf(p.role, ROLES) ?? "student",
      age: within(p.age, 8, 99),
      need: oneOf(p.need, NEEDS) ?? "",
      stress: within(p.stress, 0, 100),
      worry: oneOf(p.worry, WORRIES) ?? "",
      goal: oneOf(p.goal, GRADES) ?? "",
      style: oneOf(p.style, STYLES) ?? "clear",
      form: str(p.form, 20) || "SHS",
      programme: str(p.programme, 40),
      subjects,
      feelings,
      examDate: /^\d{4}-\d{2}-\d{2}$/.test(str(p.examDate, 10)) ? str(p.examDate, 10) : "",
      struggles: str(p.struggles, 800),
      notes: list(p.notes).map((n) => str(n, 240)).filter(Boolean).slice(0, 12),
    },
    topic: str(t.title, 120)
      ? {
          title: str(t.title, 120),
          summary: str(t.summary, 300),
          subject: str(t.subject, 60),
          mastery: typeof t.mastery === "number" ? Math.max(0, Math.min(1, t.mastery)) : null,
          missed: list(t.missed).map((q) => str(q, 300)).filter(Boolean).slice(0, 6),
        }
      : undefined,
    material: str(m.text, 1) ? { title: str(m.title, 160), text: str(m.text, 30_000) } : undefined,
  };
}

export function readPhotos(raw: unknown, max: number): Photo[] {
  return list(raw)
    .slice(0, max)
    .map((p) => obj(p))
    .filter(
      (p) =>
        typeof p.data === "string" &&
        p.data.length > 100 &&
        p.data.length < 4_000_000 &&
        ["image/jpeg", "image/png", "image/webp"].includes(String(p.mimeType)),
    )
    .map((p) => ({ data: p.data as string, mimeType: String(p.mimeType) }));
}
