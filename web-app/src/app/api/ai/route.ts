import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth-server";

export const runtime = "nodejs";

type StudioMode = "chat" | "study_guide" | "flashcards" | "practice_quiz";

interface SourceBlock {
  title: string;
  subject: string;
  content: string;
}

interface AiRequestBody {
  prompt: string;
  mode?: StudioMode;
  sources: SourceBlock[];
  student?: {
    name?: string;
    school?: string;
    formLevel?: string;
    programme?: string;
  };
  userApiKey?: string;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`ai-studio:${ip}`, 25, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Rate limit reached. Please wait a few minutes before sending another AI request." },
      { status: 429 },
    );
  }

  try {
    const body = (await req.json()) as AiRequestBody;
    const prompt = (body.prompt ?? "").trim().slice(0, 4000);
    const mode: StudioMode = body.mode ?? "chat";
    const rawSources = Array.isArray(body.sources) ? body.sources : [];
    const sources: SourceBlock[] = rawSources.slice(0, 10).map((s) => ({
      title: String(s.title ?? "Untitled").slice(0, 160),
      subject: String(s.subject ?? "General").slice(0, 80),
      content: String(s.content ?? "").slice(0, 20000),
    }));

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const citations = sources.map((s) => `${s.subject} · ${s.title}`);
    const apiKey = (body.userApiKey || process.env.GEMINI_API_KEY || "").trim();

    if (apiKey) {
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const client = new GoogleGenAI({ apiKey });

        const modeDirectives: Record<StudioMode, string> = {
          chat: "Answer clearly, step-by-step, citing the active study sources by title.",
          study_guide:
            "Produce a concise WASSCE Study Guide with Key Concepts, Core Formulas/Definitions, and WAEC Examiner Tips strictly from the provided sources.",
          flashcards:
            "Create 5 sharp Q&A flashcards strictly from the active sources formatted cleanly as Q1/A1 through Q5/A5.",
          practice_quiz:
            "Create 4 WASSCE-style multiple choice questions (A-D) from the active sources, followed by an Answer Key with brief marking-scheme explanations.",
        };

        const contextText = sources
          .map((s, idx) => `[Source ${idx + 1}: ${s.title} (${s.subject})]\n${s.content}`)
          .join("\n\n");

        const studentLine = body.student?.name
          ? `Student: ${body.student.name} (${body.student.formLevel ?? "SHS"}, ${body.student.programme ?? "SHS"}, ${body.student.school ?? "Ghana"}).`
          : "";

        const interaction = await client.interactions.create({
          model: "gemini-helium",
          system_instruction:
            `You are EduClass AI, a calm, crystal-clear NotebookLM study tutor for Ghanaian Senior High School students preparing for WASSCE. ` +
            `${studentLine} ${modeDirectives[mode]} Keep formatting clean and scannable.`,
          input: `ACTIVE NOTEBOOK SOURCES:\n${contextText || "No sources selected."}\n\nSTUDENT REQUEST:\n${prompt}`,
        });

        const text = interaction.output_text?.trim();
        if (text) {
          return NextResponse.json({
            text,
            citations,
            model: "gemini-helium",
            live: true,
          });
        }
      } catch (err) {
        console.error("Gemini Helium call failed, falling back to grounded synthesis:", err);
      }
    }

    // Grounded fallback synthesis over the student's active PDF/note sources
    const fallback = synthesizeGroundedAnswer(prompt, mode, sources);
    return NextResponse.json({
      text: fallback,
      citations,
      model: "gemini-helium (grounded mode: add GEMINI_API_KEY for live inference)",
      live: false,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

function synthesizeGroundedAnswer(
  prompt: string,
  mode: StudioMode,
  sources: SourceBlock[],
): string {
  if (sources.length === 0) {
    return "Select at least one WASSCE PDF pack or upload your own PDF/note in the Sources rail so EduClass AI can ground its answers in your material.";
  }

  if (mode === "study_guide") {
    const blocks = sources.slice(0, 3).map((s) => {
      const snippet = s.content.split("\n").filter(Boolean).slice(0, 3).join("\n• ");
      return `### ${s.title} (${s.subject})\n• ${snippet}`;
    });
    return `Here is your WASSCE Study Guide synthesized from ${sources.length} active source(s):\n\n${blocks.join("\n\n")}\n\nTip: Set \`GEMINI_API_KEY\` on Vercel/Convex to unlock live \`gemini-helium\` deep synthesis.`;
  }

  if (mode === "flashcards") {
    const cards = sources.slice(0, 3).map((s, idx) => {
      const lines = s.content.split("\n").filter((l) => l.trim().length > 15);
      return `**Q${idx + 1} (${s.subject}):** Summarize the core rule from *${s.title}*.\n**A${idx + 1}:** ${lines[0] ?? s.content.slice(0, 180)}`;
    });
    return `Generated flashcards from your active notebook sources:\n\n${cards.join("\n\n")}`;
  }

  if (mode === "practice_quiz") {
    const first = sources[0];
    return `Practice Check grounded in **${first.title}** (${first.subject}):\n\n**Q1.** Based on *${first.title}*, which statement matches the WAEC marking scheme?\nA. Skipping intermediate theorem steps is acceptable\nB. Every calculation step should cite the governing rule or formula\nC. Units and axis labels are optional\nD. Approximations should replace exact rules\n\n**Answer Key:** **B**: ${first.content.slice(0, 220)}`;
  }

  const tokens = prompt
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  let best = sources[0];
  let bestScore = -1;
  for (const s of sources) {
    const blob = `${s.title} ${s.subject} ${s.content}`.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (blob.includes(t)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  const lines = best.content.split("\n").filter((l) => l.trim().length > 0).slice(0, 4);
  return `Grounded in **${best.title}** (${best.subject}):\n\n${lines.join("\n\n")}\n\nAsk me to turn this into a **Study Guide**, **Flashcards**, or a **Practice Quiz** using the Studio pills above.`;
}
