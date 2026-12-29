import "server-only";
import { generateSystemPrompt, type LibrarySpec } from "@openuidev/lang-core";
import OpenAI from "openai";
import library from "@/lib/openui.spec.json";
import { promptOptions } from "@/lib/prompt-options";
import { TutorError, type Turn } from "./gemini";

const key = () => (process.env.THESYS_API_KEY || "").trim();
const model = () => (process.env.OPENUI_MODEL || "google/gemini-4-hydrogen-free").trim();

export const visualsReady = () => key().length > 0;

const LAYOUT = generateSystemPrompt({ library: library as LibrarySpec, promptOptions });

export const visualInstructions = (system: string) => `${LAYOUT}\n\n${system}`;

let client: OpenAI | null = null;
const gateway = () => (client ??= new OpenAI({ apiKey: key(), baseURL: "https://api.thesys.dev/v1", maxRetries: 1, timeout: 55_000 }));

/** The tutor's reply as OpenUI Lang, which the chat draws while it arrives. */
export async function* visualReply(system: string, turns: Turn[], signal: AbortSignal): AsyncGenerator<string> {
  try {
    const stream = await gateway().chat.completions.create(
      {
        model: model(),
        stream: true,
        messages: [
          { role: "system", content: visualInstructions(system) },
          ...turns.map((t): OpenAI.ChatCompletionMessageParam => {
            if (t.role === "tutor") return { role: "assistant", content: t.text };
            if (!t.photos?.length) return { role: "user", content: t.text };
            return {
              role: "user",
              content: [
                ...t.photos.map((p) => ({ type: "image_url" as const, image_url: { url: `data:${p.mimeType};base64,${p.data}` } })),
                { type: "text" as const, text: t.text },
              ],
            };
          }),
        ],
      },
      { signal },
    );
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  } catch (err) {
    if (signal.aborted) throw err;
    // Gateway's own message says which limit was hit and where to fix it. That is for the owner, not the student.
    console.error("OpenUI Gateway:", err instanceof Error ? err.message : err);
    if (err instanceof OpenAI.APIError && (err.status === 429 || String(err.code) === "429")) {
      throw new TutorError("Your tutor has reached its limit for now. Try again later.", 429);
    }
    throw new TutorError("Your tutor could not answer just now. Try again.", 502);
  }
}
