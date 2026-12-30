import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { Interactions } from "@google/genai";

import { bloodCleanAiJson } from "@/lib/blood-wasm";
import { isBridgeOn, isTrialExempt, trialStatus, unseal } from "./trial";
import { dbReady, trial } from "./db";
import { GEMINI_MODEL, thinkingLevelFor, type Effort } from "./gemini-policy";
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
    return new GoogleGenAI({ apiKey });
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
    return new GoogleGenAI({ apiKey: unseal(session.uid, row.ciphertext) });
  } catch {
    throw new TutorError("Your saved Gemini connection could not be opened. Contact EduClass support.", 503);
  }
}

function toSteps(turns: Turn[]): Interactions.Step[] {
  return turns.map((t) => {
    const text = { type: "text" as const, text: t.text };
    if (t.role === "tutor") return { type: "model_output" as const, content: [text] };
    const photos = (t.photos ?? []).map((p) => ({
      type: "image" as const,
      data: p.data,
      mime_type: p.mimeType,
    }));
    return { type: "user_input" as const, content: [...photos, text] };
  });
}

/** Use the same account, model and prompt for the one non-streaming recovery attempt. */
export function streamReply(ai: GoogleGenAI, system: string, turns: Turn[], signal: AbortSignal) {
  const request = {
    model: model(),
    system_instruction: system,
    input: toSteps(turns),
    generation_config: { thinking_level: thinkingLevelFor(turns), max_output_tokens: 1600 },
    store: false,
  };
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(50_000)]);
  return tutorStream(
    () => ai.interactions.create({ ...request, stream: true }, { signal: deadline, maxRetries: 0 }),
    async () => (await ai.interactions.create({ ...request, stream: false }, { signal: deadline, maxRetries: 0 })).output_text,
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
    const res = await ai.interactions.create({
      model: model(),
      system_instruction: opts.system,
      input: toSteps([{ role: "student", text: opts.prompt, photos: opts.photos }]),
      response_format: { type: "text", mime_type: "application/json", schema: opts.schema } as Interactions.TextResponseFormat,
      generation_config: { thinking_level: opts.effort ?? "minimal", max_output_tokens: opts.maxOutputTokens ?? 4096 },
      store: false,
    });
    const text = (res.output_text ?? "").trim();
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
