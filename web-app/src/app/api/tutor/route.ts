import { NextRequest } from "next/server";
import { streamReply, Turn } from "@/lib/server/gemini";
import { tutorSystem } from "@/lib/server/prompts";
import { errorResponse, readContext, readPhotos, requireStudent, str } from "@/lib/server/request";
import type { Stage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const STAGES: Stage[] = ["talk", "learn", "try", "check"];

/** Streams the tutor's next message as plain text. */
export async function POST(req: NextRequest) {
  try {
    await requireStudent(req);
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

    const events = await streamReply(tutorSystem(readContext(body.context), stage), turns, req.signal);
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let sent = false;
        try {
          for await (const event of events) {
            if (event.event_type === "error") throw new Error(JSON.stringify(event));
            if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
              controller.enqueue(encoder.encode(event.delta.text));
              sent = true;
            }
          }
          if (!sent) throw new Error("The model returned no text");
          controller.close();
        } catch (err) {
          if (!req.signal.aborted) console.error("Tutor stream broke:", err);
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
