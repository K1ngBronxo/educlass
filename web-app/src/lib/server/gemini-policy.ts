/** Follow Google’s rolling Flash alias for all tutor, study and key verification requests. */
export const GEMINI_MODEL = "gemini-flash-latest";

export type Effort = "minimal" | "low" | "medium" | "high";

export interface TurnLike {
  role: "student" | "tutor";
  text: string;
  photos?: unknown[];
}

const COMPLEX_MATH = /[=^√∫∑]|\\frac|\d+\s*[+\-*/×÷]\s*\d+/;
const DEEP_REASONING =
  /\b(solve|prove|derive|calculate|compute|evaluate|simplify|factori[sz]e|differentiate|integrate|work\s*out|show\s+working|step\s+by\s+step|essay|compare|contrast|explain\s+why|debug|balance\s+the\s+equation|past\s+question|wassce\s+question)\b/i;

/**
 * Quick messages (greetings, acknowledgments, stage openers, short definitions/questions)
 * skip extended thinking (`minimal`) so the tutor responds right away.
 * Longer prompts, math working, deep reasoning asks, and photo problems keep light thinking (`low`).
 */
export function isQuickTurn(turns: TurnLike[]): boolean {
  let last: TurnLike | undefined;
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].role === "student") {
      last = turns[i];
      break;
    }
  }
  if (!last) return true;
  if (last.photos?.length) return false;
  const text = last.text.trim();
  if (!text || text.startsWith("(The student has just opened this stage")) return true;
  if (text.length > 140 || text.includes("\n")) return false;
  if (COMPLEX_MATH.test(text) || DEEP_REASONING.test(text)) return false;
  return true;
}

export function thinkingLevelFor(turns: TurnLike[]): Effort {
  return isQuickTurn(turns) ? "minimal" : "low";
}

/** Flash 3.8 accepts LOW, MEDIUM and HIGH. Use the shared supported floor
 * for the rolling alias while retaining MINIMAL on compatible older releases. */
export function flashEffort(name: string, effort: Effort): Effort | undefined {
  if (/^gemini-2\./.test(name)) return undefined;
  if (effort === "minimal" && name !== "gemini-3.6-flash" && !name.includes("flash-lite")) return "low";
  return effort;
}

const DAILY_LIMIT = /(per[_\s-]?day|requestsperday|tokensperday|\bdaily\b|\brpd\b)/i;
const RATE_LIMIT = /429|RESOURCE_EXHAUSTED|rate[_\s-]?limit|quota/i;

export function rateLimitInfo(err: unknown): { status: 429; message: string; daily: boolean } | null {
  const status = Number((err as { status?: unknown })?.status);
  const raw = [
    String((err as { message?: unknown })?.message ?? ""),
    String((err as { code?: unknown })?.code ?? ""),
    String((err as { statusText?: unknown })?.statusText ?? ""),
  ].join(" ");
  if (status !== 429 && !RATE_LIMIT.test(raw)) return null;

  const zero = /limit["']?\s*[:=]\s*["']?0\b/i.test(raw);
  const daily = !zero && DAILY_LIMIT.test(raw);
  const message = zero
    ? "Google reports zero quota for this model on the connected project. Check the project’s Gemini access."
    : daily
      ? "Google reported a daily quota limit on the connected project. Instant practice is still available."
      : "Google couldn’t accept this request due to a rate limit or project quota. Wait a minute before retrying. Instant practice is still available.";
  return { status: 429, message, daily };
}

/** Only full, stable Flash models with text generation, never Lite, image, audio or Pro. */
export function newestFlash(models: Iterable<{ name?: string; supportedActions?: string[]; supportedGenerationMethods?: string[] }>) {
  const names: string[] = [];
  for (const m of models) {
    const name = m.name?.replace(/^models\//, "");
    if (name && /^gemini-\d+(?:\.\d+)?-flash(?:-\d{3})?$/.test(name)
      && (m.supportedActions ?? m.supportedGenerationMethods)?.includes("generateContent")) names.push(name);
  }
  return names.sort((a, b) => b.localeCompare(a, "en", { numeric: true }))[0];
}
