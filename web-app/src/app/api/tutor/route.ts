import { curriculumContext } from "@/lib/server/curriculum-context";
import { compactHistory } from "@/lib/compact-history";
import { NextRequest } from "next/server";
import { studentAI, streamReply, TutorError, Turn } from "@/lib/server/gemini";
import { visualInstructions } from "@/lib/server/openui";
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

/** Zero-quota keep-warm ping so the Tutor streaming lambda stays hot. */
export async function GET() {
  return Response.json({ ok: true, warm: true }, { headers: { "Cache-Control": "no-store" } });
}

/** Streams the tutor's next message directly on Gemini Flash: OpenUI Lang in an open conversation, plain text in a lesson. */
export async function POST(req: NextRequest) {
  try {
    const session = await requireStudent(req);
    const ai = await studentAI(session);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const stage = STAGES.find((s) => s === body.stage);
    const history = (Array.isArray(body.messages) ? body.messages : []).slice(-40) as Record<string, unknown>[];

    const turns: Turn[] = compactHistory(history
      .map((m): Turn => ({ role: m?.role === "tutor" ? "tutor" : "student", text: str(m?.text, 6000) }))
      .filter((t) => t.text));
    const photos = readPhotos(body.photos, 2);
    const last = turns.at(-1);
    if (photos.length && last?.role === "student") last.photos = photos;
    // The tutor opens each stage, so it may be asked to speak with no new student message.
    if (last?.role !== "student") {
      turns.push({ role: "student", text: "(The student has just opened this stage and is waiting for you to begin.)" });
    }

    const context = readContext(body.context);
    const useVisual = !stage && body.format === "visual";
    const system = useVisual ? visualInstructions(tutorSystem(context, stage, true)) : tutorSystem(context, stage, false);
    const headings = stage || context.material || last?.role !== "student" ? "" :
      curriculumContext(last.text, context.profile.subjects, context.profile.form);
    const pieces = await withFirst(streamReply(ai, system + headings, turns, req.signal));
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
    if (err instanceof TutorError) console.warn("Tutor request failed", err.status);
    return errorResponse(err);
  }
}
