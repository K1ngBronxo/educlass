import "server-only";
import { GoogleGenAI } from "@google/genai";
import { ThinkingLevel, type Content, type GenerateContentConfig } from "@google/genai";

import { bloodCleanAiJson } from "@/lib/blood-wasm";
import { isBridgeOn, isTrialExempt, trialStatus, unseal } from "./trial";
import { dbReady, trial } from "./db";
import { GEMINI_MODEL, flashEffort, newestFlash, thinkingLevelFor, type Effort } from "./gemini-policy";
import { tutorStream, tutorFailure, TutorError } from "./tutor-stream";

export const model = () => GEMINI_MODEL;
const key = () => (process.env.GEMINI_API_KEY || "").trim();

export const aiReady = () => isBridgeOn() || key().length > 0;

export { TutorError };

export interface Photo {
  data: string;
  mimeType: string;
}

export interface Turn {
  role: "student" | "tutor";
  text: string;
  photos?: Photo[];
}

export async function studentAI(session: { uid: string; email?: string; provider?: string }) {
  if (!aiReady()) throw new TutorError("The tutor is not switched on yet.", 503);
  if (!isBridgeOn() || isTrialExempt(session)) {
    const apiKey = key();
    if (!apiKey) throw new TutorError("The tutor is not switched on yet.", 503);
    return new GoogleGenAI({ apiVersion: "v1beta", apiKey });
  }
  if (session.provider !== "google") {
    throw new TutorError("Allow the tutor to use its best features with Google sign-in first.", 403);
  }
  if (!dbReady) throw new TutorError("Allow the tutor to use its best features before continuing.", 403);
  const row = await trial(session.uid).catch(() => {
    throw new TutorError("We couldn’t check your Gemini access. Try again in a moment.", 503);
  });
  if (!row || trialStatus(row) !== "active")
    throw new TutorError("Allow the tutor to use its best features before continuing.", 403);
  try {
    return new GoogleGenAI({ apiVersion: "v1beta", apiKey: unseal(session.uid, row.ciphertext) });
  } catch {
    throw new TutorError("Your saved Gemini connection could not be opened. Contact EduClass support.", 503);
  }
}

function contents(turns: Turn[]): Content[] {
  return turns.map(({ role, photos, text }) => ({
    role: role === "student" ? "user" : "model",
    parts: [...(photos ?? []).map(({ mimeType, data }) => ({ inlineData: { mimeType, data } })), { text }],
  }));
}

// Each studentAI instance belongs to one request. Parallel exam batches can share discovery.
const discovered = new WeakMap<GoogleGenAI, Promise<string | undefined>>();
async function discover(ai: GoogleGenAI, signal: AbortSignal) {
  const list = await ai.models.list({ config: { pageSize: 1000, abortSignal: signal } });
  const models = [];
  for await (const entry of list) models.push(entry);
  return newestFlash(models);
}

async function flash<T>(ai: GoogleGenAI, signal: AbortSignal, effort: Effort,
  run: (name: string, config: GenerateContentConfig) => Promise<T>, resolveLatest = false): Promise<T> {
  const latest = async () => {
    const pending = discovered.get(ai) ?? discover(ai, signal);
    discovered.set(ai, pending);
    return pending;
  };
  const generate = async (name: string) => {
    const config: GenerateContentConfig = {
      abortSignal: signal,
      httpOptions: { retryOptions: { attempts: 1 } },
    };
    const level = flashEffort(name, effort);
    if (!level) return run(name, config);
    try {
      return await run(name, { ...config, thinkingConfig: { thinkingLevel: level.toUpperCase() as ThinkingLevel } });
    } catch (err) {
      const error = err as { status?: number; message?: string };
      if (signal.aborted || error?.status !== 400 || !/thinking/i.test(error.message ?? "")) throw err;
      return run(name, config);
    }
  };
  if (resolveLatest) {
    const name = await latest().catch(() => undefined);
    signal.throwIfAborted();
    return generate(name ?? model());
  }
  try {
    return await generate(model());
  } catch (err) {
    if ((err as { status?: number })?.status !== 404 || signal.aborted) throw err;
    const name = await latest();
    if (!name) throw err;
    return generate(name);
  }
}

export function streamReply(ai: GoogleGenAI, system: string, turns: Turn[], signal: AbortSignal) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(50_000)]);
  const input = contents(turns);
  const effort = thinkingLevelFor(turns);
  const request = (model: string, config: GenerateContentConfig) => ({
    model, contents: input, config: { ...config, systemInstruction: system, maxOutputTokens: 1600 },
  });
  return tutorStream(
    (first) => flash(ai, first, effort, (name, config) => ai.models.generateContentStream(request(name, config))),
    async () => (await flash(ai, deadline, effort, (name, config) => ai.models.generateContent(request(name, config)), true)).text,
    deadline,
  );
}

/** Asks for JSON that follows `schema` and returns it parsed. */
export async function askJson(ai: GoogleGenAI, opts: {
  system: string;
  prompt: string;
  schema: object;
  photos?: Photo[];
  effort?: Effort;
  maxOutputTokens?: number;
}): Promise<unknown> {
  try {
    const res = await flash(ai, AbortSignal.timeout(50_000), opts.effort ?? "minimal",
      (model, config) => ai.models.generateContent({
        model,
        contents: contents([{ role: "student", text: opts.prompt, photos: opts.photos }]),
        config: {
          ...config,
          systemInstruction: opts.system,
          responseMimeType: "application/json",
          responseJsonSchema: opts.schema,
          maxOutputTokens: opts.maxOutputTokens ?? 4096,
        },
      }));
    const text = (res.text ?? "").trim();
    if (!text) throw new TutorError("The tutor sent back an empty answer. Try again.", 502);
    try {
      return JSON.parse(text);
    } catch (parseErr) {
      // Blood WASM single-pass JSON extractor & control-char sanitizer rescues fenced/noisy model JSON in ~30µs.
      const repaired = bloodCleanAiJson(text);
      if (repaired) return JSON.parse(repaired);
      throw parseErr;
    }
  } catch (err) {
    if (err instanceof SyntaxError) throw new TutorError("The tutor's answer was cut short. Try again.", 502);
    throw tutorFailure(err);
  }
}
