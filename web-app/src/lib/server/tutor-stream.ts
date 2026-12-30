import { rateLimitInfo } from "./gemini-policy.ts";

const OVERLOADED = "Google reported high demand for Gemini Flash. Your question is saved. Try again in a few minutes.";

export class TutorError extends Error {
  readonly status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

/** Never include raw provider messages, request data or keys in an error returned to the student. */
export function tutorFailure(error: unknown) {
  if (error instanceof TutorError) return error;
  const e = error as {status?: unknown; code?: unknown; message?: unknown; name?: string} | null;
  const limited = rateLimitInfo(e);
  if (limited) return new TutorError(limited.message, 429);
  const status = Number(e?.status ?? e?.code);
  const detail = [e?.status, e?.code, e?.message].join(" ");
  if ([401,403].includes(status) || /PERMISSION_DENIED|UNAUTHENTICATED|API_KEY_INVALID|API key not valid/i.test(detail))
    return new TutorError("Gemini denied access. Check the connected project’s API key and permissions.", 403);
  if (status === 404 || /NOT_FOUND/i.test(detail))
    return new TutorError("The tutor model is unavailable for this project. Contact EduClass support.", 503);
  if (status === 400 || /INVALID_ARGUMENT|FAILED_PRECONDITION/i.test(detail))
    return new TutorError("Gemini couldn’t process this request. Try a shorter question or a different photo.", 400);
  if (status === 503 && /high demand|overload|capacity/i.test(detail)) return new TutorError(OVERLOADED, 502);
  if (status === 504 || /DEADLINE_EXCEEDED|timed out/i.test(detail) || e?.name === "TimeoutError")
    return new TutorError("Gemini took too long to respond. Your question is still here.", 504);
  if (status >= 500 || /UNAVAILABLE|INTERNAL|fetch failed|ECONNRESET|terminated/i.test(detail))
    return new TutorError("Gemini is temporarily unavailable. Please try again in a moment.", 502);
  return new TutorError("The tutor couldn’t finish this reply. Your question is still here.", 503);
}

type Event = { text?: string; promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string }[] };

/** Only retry transient transport failures before visible output. Never replay a partial answer. */
export async function* tutorStream(
  open: (attempt: AbortSignal) => Promise<AsyncIterable<Event>>,
  complete: () => Promise<string | undefined>,
  signal: AbortSignal,
  firstTextMs = 18_000,
) {
  // Reserve time for one recovery. Stop the opening timer as soon as text arrives.
  const timeout = new AbortController();
  const attempt = AbortSignal.any([signal, timeout.signal]);
  const timer = setTimeout(() => timeout.abort(new DOMException("No text yet", "TimeoutError")), firstTextMs);
  let started = false;
  let overloaded = false;
  try {
    signal.throwIfAborted();
    for await (const event of await open(attempt)) {
      attempt.throwIfAborted();
      if (event.promptFeedback?.blockReason || ["SAFETY", "BLOCKLIST", "PROHIBITED_CONTENT", "RECITATION"].includes(event.candidates?.[0]?.finishReason ?? ""))
        throw new TutorError("Gemini couldn’t answer this question. Try rephrasing it.", 400);
      const text = event.text;
      if (text && (started || text.trim())) {
        if (!started) clearTimeout(timer);
        started = true;
        yield text;
      }
    }
    if (started) return;
  } catch (err) {
    if (signal.aborted) throw tutorFailure(signal.reason);
    const failure = tutorFailure(err);
    if (started || failure.status < 500 || (!timeout.signal.aborted && failure.status !== 502 && failure.status !== 504)) throw failure;
    overloaded = failure.message === OVERLOADED;
  } finally {
    clearTimeout(timer);
  }
  try {
    signal.throwIfAborted();
    const text = await complete();
    signal.throwIfAborted();
    if (!text?.trim()) throw new TutorError("Gemini returned no answer. Try rephrasing your question.", 502);
    yield text;
  } catch (err) {
    const failure = tutorFailure(signal.aborted ? signal.reason : err);
    if (overloaded && failure.status >= 500) throw new TutorError(OVERLOADED,502);
    throw failure;
  }
}
