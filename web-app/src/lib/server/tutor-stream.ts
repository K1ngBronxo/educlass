import { rateLimitInfo } from "./gemini-policy.ts";

const OVERLOADED = "Google reported high demand for Gemini Flash. Your question is saved. Try again in a few minutes.";

export class TutorError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Never include raw provider messages, request data or keys in an error returned to the student. */
export function tutorFailure(error: unknown) {
  if (error instanceof TutorError) return error;
  const e = error as { status?: unknown; code?: unknown; message?: unknown; name?: string } | null;
  const limited = rateLimitInfo(e);
  if (limited) return new TutorError(limited.message, 429);
  const status = Number(e?.status ?? e?.code);
  const detail = [e?.status, e?.code, e?.message].join(" ");
  if (
    [401, 403].includes(status) ||
    /PERMISSION_DENIED|UNAUTHENTICATED|API_KEY_INVALID|API key not valid/i.test(detail)
  )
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

export interface Route {
  name: string;
  firstTextMs: number;
  open: (signal: AbortSignal) => Promise<AsyncIterable<Event>>;
}

// An SDK request may take time to notice abort. Bound the wait independently.
async function untilAbort<T>(work: Promise<T>, signal: AbortSignal) {
  let abort!: () => void;
  const cancelled = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
  try {
    return await Promise.race([work, cancelled]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

// A project-wide 429 is terminal. Only move to a different model if Google
// explicitly identifies every quota violation as scoped to this one model.
function modelLimited(err: unknown, name: string) {
  const e = err as { status?: number; message?: string };
  if (e?.status !== 429 || typeof e.message !== "string") return false;
  try {
    // Streaming REST may wrap the same error in an array or a text body.
    const body = JSON.parse(e.message);
    const errors = Array.isArray(body) ? body : [body];
    return (
      errors.length > 0 &&
      errors.every((item) => {
        let error = item?.error;
        if (!error?.details && typeof error?.message === "string") {
          const nested = JSON.parse(error.message);
          error = (Array.isArray(nested) && nested.length === 1 ? nested[0] : nested)?.error;
        }
        const details = error?.details;
        if (!Array.isArray(details)) return false;
        const violations = details.flatMap((detail) => detail?.violations ?? []);
        return (
          violations.length > 0 &&
          violations.every((v) => {
            const target = v?.quotaDimensions?.model;
            return target === name || target === "models/" + name || (!target && /PerModel/i.test(v?.quotaId ?? ""));
          })
        );
      })
    );
  } catch {
    return false;
  }
}

/** Never switch models after visible text or a refusal. Only one active generation at a time. */
export async function* routeStream(
  routes: Route[],
  signal: AbortSignal,
  record: (name: string, latency: number | null) => void,
) {
  let overloaded = false;
  for (const route of routes) {
    if (signal.aborted) throw tutorFailure(signal.reason);
    const timeout = new AbortController();
    const attempt = AbortSignal.any([signal, timeout.signal]);
    const timer = setTimeout(() => timeout.abort(new DOMException("No text yet", "TimeoutError")), route.firstTextMs);
    const start = performance.now();
    let started = false;
    let iterator: AsyncIterator<Event> | undefined;
    try {
      const stream = await untilAbort(route.open(attempt), attempt);
      iterator = stream[Symbol.asyncIterator]();
      while (true) {
        const next = await untilAbort(iterator.next(), attempt);
        attempt.throwIfAborted();
        if (next.done) break;
        const event = next.value;
        if (
          event.promptFeedback?.blockReason ||
          ["SAFETY", "BLOCKLIST", "PROHIBITED_CONTENT", "RECITATION", "SPII", "IMAGE_SAFETY", "OTHER"].includes(
            event.candidates?.[0]?.finishReason ?? "",
          )
        )
          throw new TutorError("Gemini couldn’t answer this question. Try rephrasing it.", 400);
        const text = event.text;
        if (!text || (!started && !text.trim())) continue;
        if (!started) {
          clearTimeout(timer);
          started = true;
          record(route.name, performance.now() - start);
        }
        yield text;
      }
      if (started) return;
      throw new TutorError("Gemini returned no answer. Try rephrasing your question.", 502);
    } catch (err) {
      if (signal.aborted) throw tutorFailure(signal.reason);
      const failure = tutorFailure(timeout.signal.aborted ? timeout.signal.reason : err);
      const missing = Number((err as { status?: number })?.status) === 404;
      if (started || (!missing && !modelLimited(err, route.name) && failure.status !== 502 && failure.status !== 504))
        throw failure;
      record(route.name, null);
      overloaded ||= failure.message === OVERLOADED;
      if (route === routes.at(-1)) throw overloaded ? new TutorError(OVERLOADED, 502) : failure;
    } finally {
      clearTimeout(timer);
      timeout.abort();
      void iterator?.return?.().catch(() => {});
    }
  }
}
