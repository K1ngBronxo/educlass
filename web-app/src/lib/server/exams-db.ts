import "server-only";
import crypto from "crypto";
import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";
import { signPayload, verifyPayload } from "@/lib/auth-server";

export type ExamKind = "wassce" | "bece" | "custom";
export type ExamMode = "objectives" | "theory" | "mixed" | "short_answer";
export type ExamDifficulty = "foundation" | "standard" | "challenge";

export interface McqQuestion {
  id: string;
  type: "mcq";
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  marks: number;
  topic?: string;
}

export interface WrittenQuestion {
  id: string;
  type: "short" | "theory";
  prompt: string;
  marks: number;
  rubric: string;
  modelAnswer: string;
  topic?: string;
}

export type ExamQuestion = McqQuestion | WrittenQuestion;

export type SanitizedQuestion =
  | {
      id: string;
      type: "mcq";
      prompt: string;
      options: string[];
      marks: number;
      topic?: string;
    }
  | {
      id: string;
      type: "short" | "theory";
      prompt: string;
      marks: number;
      topic?: string;
    };

export interface GradedMcqItem {
  id: string;
  type: "mcq";
  prompt: string;
  options: string[];
  chosen: number;
  answer: number;
  correct: boolean;
  marksEarned: number;
  maxMarks: number;
  explanation: string;
  topic?: string;
}

export interface GradedWrittenItem {
  id: string;
  type: "short" | "theory";
  prompt: string;
  response: string;
  marksEarned: number;
  maxMarks: number;
  strengths: string;
  corrections: string;
  modelAnswer: string;
  topic?: string;
}

export type GradedItem = GradedMcqItem | GradedWrittenItem;

export interface ExamResult {
  sessionId: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  totalMarksEarned: number;
  totalMaxMarks: number;
  scorePct: number;
  mcqEarned: number;
  mcqMax: number;
  writtenEarned: number;
  writtenMax: number;
  gradeEstimate?: string;
  overallSummary: string;
  weakTopics: string[];
  items: GradedItem[];
  strikes: number;
  flagged: boolean;
  verified: boolean;
  autoSubmitted: boolean;
  overtime: boolean;
  xpAwarded: number;
  startedAt: number;
  submittedAt: number;
}

export interface StoredExamSession {
  sessionId: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  questionsJson: string;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  strikes: number;
  flagged: boolean;
  autoSubmitted: boolean;
  scorePct: number | null;
  resultJson: string | null;
  sealedToken?: string;
}

export interface ExamSessionSummary {
  sessionId: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  strikes: number;
  flagged: boolean;
  autoSubmitted: boolean;
  scorePct: number | null;
  resultJson: string | null;
}

const convexUrl = (process.env.NEXT_PUBLIC_CONVEX_URL || process.env.CONVEX_URL || "").trim();
const backendSecret = (process.env.BACKEND_SECRET || "").trim();
export const examDbReady =
  /^https?:\/\//.test(convexUrl) && !convexUrl.includes("your-deployment") && backendSecret.length >= 24;

const client = examDbReady ? new ConvexHttpClient(convexUrl) : null;
const examsApi = anyApi.exams;

const SUBMIT_GRACE_MS = 15_000;
const MIN_DURATION_MS = 60_000;
const MAX_DURATION_MS = 4 * 3_600_000;

export function sanitizeQuestions(questions: ExamQuestion[]): SanitizedQuestion[] {
  return questions.map((q) => {
    if (q.type === "mcq") {
      return {
        id: q.id,
        type: "mcq",
        prompt: q.prompt,
        options: q.options,
        marks: q.marks,
        ...(q.topic ? { topic: q.topic } : {}),
      };
    }
    return {
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      marks: q.marks,
      ...(q.topic ? { topic: q.topic } : {}),
    };
  });
}

function sealingKey(): Buffer {
  const raw =
    process.env.AUTH_SECRET ||
    process.env.BACKEND_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.AUTH_GOOGLE_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "educlass-local-development-only");
  if (!raw) throw new Error("AUTH_SECRET is not set");
  return crypto.createHash("sha256").update(`educlass-exam-seal:${raw}`).digest();
}

function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", sealingKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decryptSecret(ciphertext: string): string | null {
  try {
    const raw = Buffer.from(ciphertext, "base64url");
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", sealingKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

interface SealedExamPayload {
  v: 1;
  sessionId: string;
  uid: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  startedAt: number;
  expiresAt: number;
  strikes: number;
  flagged: boolean;
  /** AES-256-GCM encrypted questionsJson so answer keys are never readable by the client. */
  enc: string;
}

interface FallbackRecord {
  uid: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  questionsJson: string;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  strikes: number;
  flagged: boolean;
  autoSubmitted: boolean;
  scorePct: number | null;
  resultJson: string | null;
}

const fallbackStore = new Map<string, FallbackRecord>();

function pruneFallbackStore() {
  if (fallbackStore.size < 400) return;
  const cutoff = Date.now() - 24 * 3_600_000;
  for (const [id, rec] of fallbackStore) {
    if (rec.startedAt < cutoff) fallbackStore.delete(id);
  }
}

function buildSealedToken(rec: FallbackRecord, sessionId: string): string {
  const payload: SealedExamPayload = {
    v: 1,
    sessionId,
    uid: rec.uid,
    kind: rec.kind,
    subject: rec.subject,
    topic: rec.topic,
    mode: rec.mode,
    difficulty: rec.difficulty,
    startedAt: rec.startedAt,
    expiresAt: rec.expiresAt,
    strikes: rec.strikes,
    flagged: rec.flagged,
    enc: encryptSecret(rec.questionsJson),
  };
  return signPayload(payload);
}

function unsealForUser(uid: string, sessionId: string, sealedToken?: string): FallbackRecord | null {
  const mem = fallbackStore.get(sessionId);
  if (mem && mem.uid === uid) return mem;
  if (!sealedToken) return null;
  const payload = verifyPayload<SealedExamPayload>(sealedToken);
  if (!payload || payload.v !== 1 || payload.uid !== uid || payload.sessionId !== sessionId) return null;
  const questionsJson = decryptSecret(payload.enc);
  if (!questionsJson) return null;
  const restored: FallbackRecord = {
    uid: payload.uid,
    kind: payload.kind,
    subject: payload.subject,
    topic: payload.topic,
    mode: payload.mode,
    difficulty: payload.difficulty,
    questionsJson,
    startedAt: payload.startedAt,
    expiresAt: payload.expiresAt,
    submittedAt: null,
    strikes: payload.strikes,
    flagged: payload.flagged,
    autoSubmitted: false,
    scorePct: null,
    resultJson: null,
  };
  fallbackStore.set(sessionId, restored);
  return restored;
}

export async function createExamSession(input: {
  uid: string;
  kind: ExamKind;
  subject: string;
  topic: string;
  mode: string;
  difficulty: string;
  questions: ExamQuestion[];
  durationMs: number;
}): Promise<{ sessionId: string; startedAt: number; expiresAt: number; sealedToken?: string }> {
  const questionsJson = JSON.stringify(input.questions);
  const clampedDuration = Math.max(MIN_DURATION_MS, Math.min(MAX_DURATION_MS, Math.round(input.durationMs)));

  if (client) {
    try {
      const res = (await client.mutation(examsApi.create, {
        secret: backendSecret,
        uid: input.uid,
        kind: input.kind,
        subject: input.subject,
        topic: input.topic,
        mode: input.mode,
        difficulty: input.difficulty,
        questionsJson,
        durationMs: clampedDuration,
      })) as { sessionId: string; startedAt: number; expiresAt: number };
      return res;
    } catch (err) {
      console.error("Convex exams.create failed, falling back to sealed token:", (err as Error)?.message);
    }
  }

  pruneFallbackStore();
  const sessionId = `local_${crypto.randomBytes(12).toString("hex")}`;
  const startedAt = Date.now();
  const expiresAt = startedAt + clampedDuration;
  const rec: FallbackRecord = {
    uid: input.uid,
    kind: input.kind,
    subject: input.subject,
    topic: input.topic,
    mode: input.mode,
    difficulty: input.difficulty,
    questionsJson,
    startedAt,
    expiresAt,
    submittedAt: null,
    strikes: 0,
    flagged: false,
    autoSubmitted: false,
    scorePct: null,
    resultJson: null,
  };
  fallbackStore.set(sessionId, rec);
  return { sessionId, startedAt, expiresAt, sealedToken: buildSealedToken(rec, sessionId) };
}

export async function getExamSession(
  uid: string,
  sessionId: string,
  opts: { includeSecrets?: boolean; sealedToken?: string } = {},
): Promise<StoredExamSession | null> {
  const isLocal = sessionId.startsWith("local_");
  if (client && !isLocal) {
    const row = (await client.query(examsApi.get, {
      secret: backendSecret,
      uid,
      sessionId,
      includeSecrets: Boolean(opts.includeSecrets),
    })) as StoredExamSession | null;
    if (row) return row;
  }

  const rec = unsealForUser(uid, sessionId, opts.sealedToken);
  if (!rec) return null;
  const questions = JSON.parse(rec.questionsJson) as ExamQuestion[];
  return {
    sessionId,
    kind: rec.kind,
    subject: rec.subject,
    topic: rec.topic,
    mode: rec.mode,
    difficulty: rec.difficulty,
    questionsJson:
      opts.includeSecrets || rec.submittedAt !== null
        ? rec.questionsJson
        : JSON.stringify(sanitizeQuestions(questions)),
    startedAt: rec.startedAt,
    expiresAt: rec.expiresAt,
    submittedAt: rec.submittedAt,
    strikes: rec.strikes,
    flagged: rec.flagged,
    autoSubmitted: rec.autoSubmitted,
    scorePct: rec.scorePct,
    resultJson: rec.submittedAt !== null ? rec.resultJson : null,
    sealedToken: buildSealedToken(rec, sessionId),
  };
}

export async function recordExamStrike(
  uid: string,
  sessionId: string,
  sealedToken?: string,
): Promise<{
  strikes: number;
  flagged: boolean;
  mustAutoSubmit: boolean;
  alreadySubmitted: boolean;
  sealedToken?: string;
}> {
  const isLocal = sessionId.startsWith("local_");
  if (client && !isLocal) {
    return (await client.mutation(examsApi.recordStrike, {
      secret: backendSecret,
      uid,
      sessionId,
    })) as {
      strikes: number;
      flagged: boolean;
      mustAutoSubmit: boolean;
      alreadySubmitted: boolean;
    };
  }

  const rec = unsealForUser(uid, sessionId, sealedToken);
  if (!rec) throw new Error("Exam session not found.");
  if (rec.submittedAt !== null) {
    return {
      strikes: rec.strikes,
      flagged: rec.flagged,
      mustAutoSubmit: false,
      alreadySubmitted: true,
    };
  }
  // Never allow an older sealedToken to roll back strike count.
  const tokenStrikes = sealedToken ? (verifyPayload<SealedExamPayload>(sealedToken)?.strikes ?? 0) : 0;
  rec.strikes = Math.max(rec.strikes, tokenStrikes) + 1;
  rec.flagged = rec.flagged || rec.strikes >= 3;
  return {
    strikes: rec.strikes,
    flagged: rec.flagged,
    mustAutoSubmit: rec.strikes >= 3,
    alreadySubmitted: false,
    sealedToken: buildSealedToken(rec, sessionId),
  };
}

export async function submitExamSession(input: {
  uid: string;
  sessionId: string;
  scorePct: number;
  result: ExamResult;
  autoSubmitted: boolean;
  flagged?: boolean;
  receivedAt: number;
  sealedToken?: string;
}): Promise<{
  alreadySubmitted: boolean;
  result: ExamResult;
}> {
  const isLocal = input.sessionId.startsWith("local_");
  if (client && !isLocal) {
    const res = (await client.mutation(examsApi.submit, {
      secret: backendSecret,
      uid: input.uid,
      sessionId: input.sessionId,
      scorePct: input.scorePct,
      resultJson: JSON.stringify(input.result),
      autoSubmitted: input.autoSubmitted,
      flagged: input.flagged,
      receivedAt: input.receivedAt,
    })) as {
      alreadySubmitted: boolean;
      submittedAt: number;
      scorePct: number;
      flagged: boolean;
      autoSubmitted: boolean;
      overtime: boolean;
      xpAwarded: number;
      resultJson: string | null;
    };
    const parsed = res.resultJson ? (JSON.parse(res.resultJson) as ExamResult) : input.result;
    return { alreadySubmitted: res.alreadySubmitted, result: parsed };
  }

  const rec = unsealForUser(input.uid, input.sessionId, input.sealedToken);
  if (!rec) throw new Error("Exam session not found.");
  if (rec.submittedAt !== null && rec.resultJson) {
    return { alreadySubmitted: true, result: JSON.parse(rec.resultJson) as ExamResult };
  }
  const now = Date.now();
  const overtime = input.receivedAt > rec.expiresAt + SUBMIT_GRACE_MS;
  const finalFlagged = Boolean(rec.flagged || input.flagged || rec.strikes >= 3);
  const finalAuto = input.autoSubmitted || overtime || rec.strikes >= 3;
  const finalPct = overtime ? Math.min(input.scorePct, 50) : input.scorePct;

  const finalResult: ExamResult = {
    ...input.result,
    scorePct: finalPct,
    strikes: rec.strikes,
    flagged: finalFlagged,
    verified: !finalFlagged && !overtime,
    autoSubmitted: finalAuto,
    overtime,
    xpAwarded: 0,
    submittedAt: now,
  };
  rec.submittedAt = now;
  rec.scorePct = finalPct;
  rec.flagged = finalFlagged;
  rec.autoSubmitted = finalAuto;
  rec.resultJson = JSON.stringify(finalResult);
  return { alreadySubmitted: false, result: finalResult };
}

export async function listExamSessions(
  uid: string,
  opts: { kind?: ExamKind; limit?: number } = {},
): Promise<ExamSessionSummary[]> {
  if (client) {
    try {
      return (await client.query(examsApi.list, {
        secret: backendSecret,
        uid,
        ...(opts.kind ? { kind: opts.kind } : {}),
        ...(opts.limit ? { limit: opts.limit } : {}),
      })) as ExamSessionSummary[];
    } catch (err) {
      console.error("Convex exams.list failed, reading fallback store:", (err as Error)?.message);
    }
  }
  const rows: ExamSessionSummary[] = [];
  for (const [sessionId, rec] of fallbackStore) {
    if (rec.uid !== uid) continue;
    if (opts.kind && rec.kind !== opts.kind) continue;
    rows.push({
      sessionId,
      kind: rec.kind,
      subject: rec.subject,
      topic: rec.topic,
      mode: rec.mode,
      difficulty: rec.difficulty,
      startedAt: rec.startedAt,
      expiresAt: rec.expiresAt,
      submittedAt: rec.submittedAt,
      strikes: rec.strikes,
      flagged: rec.flagged,
      autoSubmitted: rec.autoSubmitted,
      scorePct: rec.scorePct,
      resultJson: rec.submittedAt !== null ? rec.resultJson : null,
    });
  }
  return rows.sort((a, b) => b.startedAt - a.startedAt).slice(0, opts.limit ?? 20);
}
