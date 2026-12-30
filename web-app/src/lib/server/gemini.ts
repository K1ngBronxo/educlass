import "server-only";
import { createHash } from "node:crypto";
import { FlashRouter, type Task } from "./flash-router";
import { GoogleGenAI } from "@google/genai";
import { ThinkingLevel, type Content, type GenerateContentConfig } from "@google/genai";

import { bloodCleanAiJson } from "@/lib/blood-wasm";
import { GEMINI_MODEL, flashEffort, thinkingLevelFor, type Effort } from "./gemini-policy";
import { routeStream, tutorFailure, TutorError } from "./tutor-stream";

export const model = () => GEMINI_MODEL;
const key = () => (process.env.GEMINI_API_KEY || "").trim();

export const aiReady = () => key().length > 0;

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

// Never pool Google clients. Expire metadata after idle periods and bound memory
// even on a long-lived server handling many distinct students.
const states = new Map<string, { router: FlashRouter; expires: number }>();
const clients = new WeakMap<GoogleGenAI, FlashRouter>();
export function geminiClient(apiKey: string) {
  const id = createHash("sha256").update(apiKey).digest("hex");
  const state = states.get(id);
  const router = state && state.expires > Date.now() ? state.router : new FlashRouter();
  states.delete(id);
  if (states.size >= 128) states.delete(states.keys().next().value!);
  states.set(id, { router, expires: Date.now() + 600_000 });
  const ai = new GoogleGenAI({ apiVersion: "v1beta", apiKey });
  clients.set(ai, router);
  return ai;
}

// Each route authenticates and rate-limits the session with requireStudent first.
export async function studentAI(_session: { uid: string }) {
  const apiKey = key();
  if (!apiKey) throw new TutorError("Gemini is not configured on EduClass. Contact support.", 503);
  return geminiClient(apiKey);
}

function contents(turns: Turn[]): Content[] {
  return turns.map(({ role, photos, text }) => ({
    role: role === "student" ? "user" : "model",
    parts: [...(photos ?? []).map(({ mimeType, data }) => ({ inlineData: { mimeType, data } })), { text }],
  }));
}

async function discover(ai: GoogleGenAI, signal: AbortSignal) {
  const list = await ai.models.list({
    config: { pageSize: 1000, abortSignal: signal, httpOptions: { retryOptions: { attempts: 1 } } },
  });
  const models = [];
  for await (const entry of list) models.push(entry);
  return models;
}

async function* routed(
  ai: GoogleGenAI,
  task: Task,
  effort: Effort,
  deadline: AbortSignal,
  request: { contents: Content[]; config: GenerateContentConfig },
) {
  if (deadline.aborted) throw tutorFailure(deadline.reason);
  const router = clients.get(ai) ?? new FlashRouter();
  const choices = await router.candidates((signal) => discover(ai, signal), task);
  const models = choices.slice(0, task === "json" ? 2 : 3);
  const routes = models.map((name, i) => ({
    name,
    firstTextMs:
      i === models.length - 1
        ? 30_000
        : task === "json"
          ? 16_000
          : task === "quick"
            ? i === 0
              ? 3200
              : 5500
            : i === 0
              ? 4500
              : 7500,
    open: async (signal: AbortSignal) => {
      const level = flashEffort(name, effort);
      const send = async (thinking: boolean) => {
        const config: GenerateContentConfig = {
          ...request.config,
          abortSignal: signal,
          httpOptions: { retryOptions: { attempts: 1 } },
          ...(thinking && level ? { thinkingConfig: { thinkingLevel: level.toUpperCase() as ThinkingLevel } } : {}),
        };
        const params = { model: name, contents: request.contents, config };
        if (task !== "json") return ai.models.generateContentStream(params);
        const response = await ai.models.generateContent(params);
        return (async function* () {
          yield response;
        })();
      };
      try {
        return await send(true);
      } catch (err) {
        const error = err as { status?: number; message?: string };
        if (!level || signal.aborted || error?.status !== 400 || !/thinking/i.test(error.message ?? "")) throw err;
        return send(false);
      }
    },
  }));
  yield* routeStream(routes, deadline, (name, latency) => router.record(task, name, latency));
}

export function streamReply(ai: GoogleGenAI, system: string, turns: Turn[], signal: AbortSignal) {
  const effort = thinkingLevelFor(turns);
  return routed(
    ai,
    turns.at(-1)?.photos?.length ? "photo" : effort === "minimal" ? "quick" : "deep",
    effort,
    AbortSignal.any([signal, AbortSignal.timeout(50_000)]),
    {
      contents: contents(turns),
      config: { systemInstruction: system, maxOutputTokens: 1600 },
    },
  );
}

/** Asks for JSON that follows `schema` and returns it parsed. */
export async function askJson(
  ai: GoogleGenAI,
  opts: {
    system: string;
    prompt: string;
    schema: object;
    photos?: Photo[];
    effort?: Effort;
    maxOutputTokens?: number;
  },
): Promise<unknown> {
  try {
    const response = routed(ai, "json", opts.effort ?? "minimal", AbortSignal.timeout(50_000), {
      contents: contents([{ role: "student", text: opts.prompt, photos: opts.photos }]),
      config: {
        systemInstruction: opts.system,
        responseMimeType: "application/json",
        responseJsonSchema: opts.schema,
        maxOutputTokens: opts.maxOutputTokens ?? 4096,
      },
    });
    let text = "";
    for await (const chunk of response) text += chunk;
    text = text.trim();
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
