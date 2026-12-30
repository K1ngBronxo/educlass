import { v } from "convex/values";
import { type Track, TRACK_IDS } from "../src/lib/tracks";
import { periods } from "./challenges";
import { stop, who } from "./common";
import { assertServer, mutation, query, type Read, type Write } from "./shared";
import { schoolDelta } from "./together";

const MIN_DURATION_MS = 60_000;
const MAX_DURATION_MS = 4 * 3_600_000;
const SUBMIT_GRACE_MS = 15_000;
const MAX_GRADING_LAG_MS = 120_000;

const EXAM_KIND = v.union(v.literal("wassce"), v.literal("bece"), v.literal("custom"));

const SUBJECT_TO_TRACK: Record<string, Track> = {
  core_maths: "maths",
  emaths: "maths",
  maths_support: "maths",
  fin_accounting: "maths",
  cost_accounting: "maths",
  economics: "maths",
  int_science: "science",
  physics: "science",
  chemistry: "science",
  biology: "science",
  biomedical: "science",
  agriculture: "science",
  agric: "science",
  food: "science",
  english: "english",
  english_support: "english",
  literature: "english",
  french: "english",
  arabic: "english",
  spanish: "english",
  ghanaian_language: "english",
  akuapem_twi: "english",
  asante_twi: "english",
  dagaare: "english",
  dagbanli: "english",
  dangme: "english",
  ewe: "english",
  ga: "english",
  gonja: "english",
  gurene: "english",
  kasem: "english",
  mfantse: "english",
  nzema: "english",
  social: "social",
  government: "social",
  geography: "social",
  history: "social",
  crs: "social",
  irs: "social",
  rme: "social",
  business: "social",
  entrepreneurship: "social",
  living: "social",
  peh: "social",
  peh_elective: "social",
  art_foundation: "social",
  art_studio: "social",
  gka: "social",
  graphic: "social",
  music: "social",
  performing: "social",
  clothing: "social",
  computing: "computing",
  ict: "computing",
  robotics: "computing",
  t_it: "computing",
  t_hardware: "computing",
  t_software: "computing",
  t_graphic: "computing",
};

function trackForSubject(subject: string): Track {
  if (Object.prototype.hasOwnProperty.call(SUBJECT_TO_TRACK, subject)) return SUBJECT_TO_TRACK[subject];
  if (
    subject.startsWith("t_") ||
    [
      "engineering",
      "engineering_design",
      "aerospace",
      "manufacturing",
      "applied_tech",
      "design_comm",
      "auto_metal",
      "building_wood",
      "electrical_electronic",
      "tech_drawing",
      "building_con",
      "woodwork",
      "metalwork",
      "auto_mech",
      "applied_elec",
      "electronics",
    ].includes(subject)
  ) {
    return "technical";
  }
  return "maths";
}

function sanitizeQuestionsJson(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return "[]";
    const cleaned = parsed.map((item) => {
      if (!item || typeof item !== "object") return item;
      const q = item as Record<string, unknown>;
      const base: Record<string, unknown> = {
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        marks: q.marks,
      };
      if (typeof q.topic === "string" && q.topic) base.topic = q.topic;
      if (q.type === "mcq" && Array.isArray(q.options)) base.options = q.options;
      return base;
    });
    return JSON.stringify(cleaned);
  } catch {
    return "[]";
  }
}

async function awardVerifiedExamXp(ctx: Write, uid: string, subject: string, scorePct: number): Promise<number> {
  const profile = await ctx.db
    .query("competitors")
    .withIndex("by_uid", (q) => q.eq("uid", uid))
    .unique();
  if (!profile || !profile.visible) return 0;

  const xpGain = Math.max(5, Math.min(40, Math.round(10 + (Math.max(0, Math.min(100, scorePct)) / 100) * 25)));
  const track = trackForSubject(subject);
  const { week, month } = periods(Date.now());

  for (const period of [week, month]) {
    const existing = await ctx.db
      .query("standings")
      .withIndex("by_user", (q) => q.eq("uid", uid).eq("period", period))
      .unique();
    if (existing) {
      const prevTrack = (existing[track] as number | undefined) ?? 0;
      await ctx.db.patch(existing._id, {
        xp: existing.xp + xpGain,
        [track]: prevTrack + xpGain,
      });
      await schoolDelta(ctx, period, existing.school, xpGain, 0);
    } else {
      const baseTracks = Object.fromEntries(TRACK_IDS.map((t) => [t, t === track ? xpGain : 0])) as Record<
        Track,
        number
      >;
      await ctx.db.insert("standings", {
        uid,
        period,
        school: profile.school,
        region: profile.region,
        alias: profile.alias,
        icon: profile.icon,
        avatar: profile.avatar,
        xp: xpGain,
        ...baseTracks,
      });
      await schoolDelta(ctx, period, profile.school, xpGain, 1);
    }
  }
  return xpGain;
}

async function findOwnedSession(ctx: Read, sessionId: string, uid: string) {
  const id = ctx.db.normalizeId("examSessions", sessionId);
  if (!id) return null;
  const row = await ctx.db.get(id);
  if (!row || row.uid !== uid) return null;
  return row;
}

export const create = mutation({
  args: {
    ...who,
    kind: EXAM_KIND,
    subject: v.string(),
    topic: v.string(),
    mode: v.string(),
    difficulty: v.string(),
    questionsJson: v.string(),
    durationMs: v.number(),
  },
  handler: async (ctx, { secret, uid, kind, subject, topic, mode, difficulty, questionsJson, durationMs }) => {
    assertServer(secret);
    const startedAt = Date.now();
    const clampedDuration = Math.max(MIN_DURATION_MS, Math.min(MAX_DURATION_MS, Math.round(durationMs)));
    const expiresAt = startedAt + clampedDuration;
    const id = await ctx.db.insert("examSessions", {
      uid,
      kind,
      subject: subject.slice(0, 60),
      topic: topic.slice(0, 180),
      mode: mode.slice(0, 40),
      difficulty: difficulty.slice(0, 40),
      questionsJson,
      startedAt,
      expiresAt,
      strikes: 0,
      flagged: false,
      autoSubmitted: false,
    });
    return { sessionId: String(id), startedAt, expiresAt };
  },
});

export const get = query({
  args: {
    ...who,
    sessionId: v.string(),
    includeSecrets: v.optional(v.boolean()),
  },
  handler: async (ctx, { secret, uid, sessionId, includeSecrets }) => {
    assertServer(secret);
    const row = await findOwnedSession(ctx, sessionId, uid);
    if (!row) return null;

    const isSubmitted = typeof row.submittedAt === "number";
    // Never return raw answer keys to client callers before submission;
    // even if the clock expired, answers only come back once submitted.
    const questionsJson =
      includeSecrets || isSubmitted ? row.questionsJson : sanitizeQuestionsJson(row.questionsJson);

    return {
      sessionId: String(row._id),
      kind: row.kind,
      subject: row.subject,
      topic: row.topic,
      mode: row.mode,
      difficulty: row.difficulty,
      questionsJson,
      startedAt: row.startedAt,
      expiresAt: row.expiresAt,
      submittedAt: row.submittedAt ?? null,
      strikes: row.strikes,
      flagged: row.flagged,
      autoSubmitted: row.autoSubmitted,
      scorePct: row.scorePct ?? null,
      resultJson: isSubmitted ? (row.resultJson ?? null) : null,
    };
  },
});

export const recordStrike = mutation({
  args: {
    ...who,
    sessionId: v.string(),
  },
  handler: async (ctx, { secret, uid, sessionId }) => {
    assertServer(secret);
    const row = await findOwnedSession(ctx, sessionId, uid);
    if (!row) throw stop("Exam session not found.");
    if (typeof row.submittedAt === "number") {
      return {
        strikes: row.strikes,
        flagged: row.flagged,
        mustAutoSubmit: false,
        alreadySubmitted: true,
      };
    }
    const strikes = row.strikes + 1;
    const flagged = row.flagged || strikes >= 3;
    await ctx.db.patch(row._id, { strikes, flagged });
    return {
      strikes,
      flagged,
      mustAutoSubmit: strikes >= 3,
      alreadySubmitted: false,
    };
  },
});

export const submit = mutation({
  args: {
    ...who,
    sessionId: v.string(),
    scorePct: v.number(),
    resultJson: v.string(),
    autoSubmitted: v.boolean(),
    flagged: v.optional(v.boolean()),
    receivedAt: v.optional(v.number()),
  },
  handler: async (ctx, { secret, uid, sessionId, scorePct, resultJson, autoSubmitted, flagged, receivedAt }) => {
    assertServer(secret);
    const row = await findOwnedSession(ctx, sessionId, uid);
    if (!row) throw stop("Exam session not found.");

    // Idempotency: never re-grade or double-award XP on a session that was already submitted.
    if (typeof row.submittedAt === "number") {
      return {
        alreadySubmitted: true,
        submittedAt: row.submittedAt,
        scorePct: row.scorePct ?? 0,
        flagged: row.flagged,
        autoSubmitted: row.autoSubmitted,
        overtime: false,
        xpAwarded: 0,
        resultJson: row.resultJson ?? null,
      };
    }

    const now = Date.now();
    // Trust server-captured receipt time only when bounded within a safe grading window.
    const effectiveTime =
      typeof receivedAt === "number" &&
      receivedAt >= row.startedAt &&
      receivedAt <= now &&
      now - receivedAt <= MAX_GRADING_LAG_MS
        ? receivedAt
        : now;

    const overtime = effectiveTime > row.expiresAt + SUBMIT_GRACE_MS;
    const finalAutoSubmitted = autoSubmitted || overtime || row.strikes >= 3;
    const finalFlagged = Boolean(row.flagged || flagged || row.strikes >= 3);
    const rawPct = Math.max(0, Math.min(100, Math.round(scorePct)));
    // Overtime submissions are marked overtime and capped so late hand-ins cannot inflate rankings.
    const finalScorePct = overtime ? Math.min(rawPct, 50) : rawPct;

    let xpAwarded = 0;
    if (!finalFlagged && !overtime) {
      xpAwarded = await awardVerifiedExamXp(ctx, uid, row.subject, finalScorePct);
    }

    // Stamp authoritative server fields into resultJson before persisting.
    let finalResultJson = resultJson;
    try {
      const parsed = JSON.parse(resultJson) as Record<string, unknown>;
      parsed.scorePct = finalScorePct;
      parsed.strikes = row.strikes;
      parsed.flagged = finalFlagged;
      parsed.verified = !finalFlagged && !overtime;
      parsed.autoSubmitted = finalAutoSubmitted;
      parsed.overtime = overtime;
      parsed.xpAwarded = xpAwarded;
      parsed.submittedAt = now;
      finalResultJson = JSON.stringify(parsed);
    } catch {
      // Keep raw JSON string if parsing fails.
    }

    await ctx.db.patch(row._id, {
      submittedAt: now,
      scorePct: finalScorePct,
      resultJson: finalResultJson,
      autoSubmitted: finalAutoSubmitted,
      flagged: finalFlagged,
    });

    return {
      alreadySubmitted: false,
      submittedAt: now,
      scorePct: finalScorePct,
      flagged: finalFlagged,
      autoSubmitted: finalAutoSubmitted,
      overtime,
      xpAwarded,
      resultJson: finalResultJson,
    };
  },
});

export const list = query({
  args: {
    ...who,
    kind: v.optional(EXAM_KIND),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { secret, uid, kind, limit }) => {
    assertServer(secret);
    const take = Math.max(1, Math.min(50, Math.floor(limit ?? 20)));
    const rows = await ctx.db
      .query("examSessions")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .order("desc")
      .take(kind ? Math.min(100, take * 3) : take);

    const filtered = kind ? rows.filter((r) => r.kind === kind).slice(0, take) : rows;
    return filtered.map((r) => ({
      sessionId: String(r._id),
      kind: r.kind,
      subject: r.subject,
      topic: r.topic,
      mode: r.mode,
      difficulty: r.difficulty,
      startedAt: r.startedAt,
      expiresAt: r.expiresAt,
      submittedAt: r.submittedAt ?? null,
      strikes: r.strikes,
      flagged: r.flagged,
      autoSubmitted: r.autoSubmitted,
      scorePct: r.scorePct ?? null,
      resultJson: typeof r.submittedAt === "number" ? (r.resultJson ?? null) : null,
    }));
  },
});
