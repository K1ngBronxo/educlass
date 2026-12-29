import { isBridgeOn, isTrialExempt } from "@/lib/server/trial";
import { NextRequest } from "next/server";
import { studentAI, aiReady, streamReply, Turn } from "@/lib/server/gemini";
import { visualInstructions, visualReply, visualsReady } from "@/lib/server/openui";
import { tutorSystem } from "@/lib/server/prompts";
import { errorResponse, readContext, readPhotos, requireStudent, str } from "@/lib/server/request";
import type { Stage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const STAGES: Stage[] = ["talk", "learn", "try", "check"];

/** The first piece is fetched before answering, so a refusal can still become a proper error. */
async function withFirst(source: AsyncIterable<string>): Promise<AsyncIterable<string>> {
  const pieces = source[Symbol.asyncIterator]();
  const first = await pieces.next();
  return (async function* () {
    if (!first.done) yield first.value;
    yield* { [Symbol.asyncIterator]: () => pieces };
  })();
}

async function* geminiText(ai: Awaited<ReturnType<typeof studentAI>>, system: string, turns: Turn[], signal: AbortSignal): AsyncGenerator<string> {
  for await (const event of await streamReply(ai, system, turns, signal)) {
    if (event.event_type === "error") throw new Error(JSON.stringify(event));
    if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) yield event.delta.text;
  }
}

/** Streams the tutor's next message: OpenUI Lang in an open conversation, plain text in a lesson. */
export async function POST(req: NextRequest) {
  try {
    const session = await requireStudent(req);
    const trialRequired = isBridgeOn() && !isTrialExempt(session);
    const ai = trialRequired ? await studentAI(session) : null;
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const stage = STAGES.find((s) => s === body.stage);
    const history = (Array.isArray(body.messages) ? body.messages : []).slice(-40) as Record<string, unknown>[];

    const turns: Turn[] = history
      .map((m): Turn => ({ role: m?.role === "tutor" ? "tutor" : "student", text: str(m?.text, 6000) }))
      .filter((t) => t.text);
    const photos = readPhotos(body.photos, 2);
    const last = turns.at(-1);
    if (photos.length && last?.role === "student") last.photos = photos;
    // The tutor opens each stage, so it may be asked to speak with no new student message.
    if (last?.role !== "student") {
      turns.push({ role: "student", text: "(The student has just opened this stage and is waiting for you to begin.)" });
    }

    const context = readContext(body.context);
    const plain = async function* () { yield* geminiText(ai ?? await studentAI(session), tutorSystem(context, stage), turns, req.signal); };
    let pieces: AsyncIterable<string>;
    if (ai && !stage) {
      const system = visualInstructions(tutorSystem(context, stage, true));
      pieces = await withFirst(geminiText(ai, system, turns, req.signal));
    } else if (!trialRequired && !stage && visualsReady()) {
      try {
        pieces = await withFirst(visualReply(tutorSystem(context, stage, true), turns, req.signal));
      } catch (err) {
        // A student should still get an answer when the visual service is down or out of quota.
        if (req.signal.aborted || !aiReady()) throw err;
        pieces = await withFirst(plain());
      }
    } else pieces = await withFirst(plain());
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let sent = false;
        try {
          for await (const text of pieces) {
            controller.enqueue(encoder.encode(text));
            sent = true;
          }
          if (!sent) throw new Error("The model returned no text");
          controller.close();
        } catch (err) {
          if (!req.signal.aborted) console.error("Tutor stream broke");
          // Breaking the stream lets the client tell "finished" from "cut off".
          controller.error(err);
        }
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
