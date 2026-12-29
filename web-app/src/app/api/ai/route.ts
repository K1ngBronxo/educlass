import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth-server";

export const runtime = "nodejs";

export type StudioMode =
  | "chat"
  | "socratic"
  | "study_guide"
  | "flashcards"
  | "practice_quiz"
  | "guided_lesson"
  | "podcast"
  | "true_false"
  | "knowledge_gaps"
  | "oral_mock"
  | "written_mock"
  | "whiteboard_steps"
  | "quiz_json"
  | "daily_plan_json";

interface SourceBlock {
  title: string;
  subject: string;
  content: string;
}

interface AiRequestBody {
  prompt: string;
  mode?: StudioMode;
  sources: SourceBlock[];
  imageBase64?: string;
  imageMimeType?: string;
  student?: {
    name?: string;
    school?: string;
    formLevel?: string;
    programme?: string;
  };
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`ai-studio:${ip}`, 35, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Rate limit reached. Please wait a few minutes before sending another request." },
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

    const hasImage =
      typeof body.imageBase64 === "string" &&
      body.imageBase64.length > 20 &&
      body.imageBase64.length < 4_500_000;

    if (!prompt && !hasImage) {
      return NextResponse.json({ error: "Prompt or problem photo is required" }, { status: 400 });
    }

    const citations = sources.map((s) => `${s.subject} · ${s.title}`);
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();

    if (apiKey) {
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const client = new GoogleGenAI({ apiKey });

        const modeDirectives: Record<StudioMode, string> = {
          chat: "Answer clearly, step-by-step, using clean Markdown and LaTeX ($...$ for inline math, $$...$$ for display equations) when helpful.",
          socratic:
            "Act as a patient Socratic tutor. Never give away the final answer immediately. Diagnose what the student understands, explain only the next step clearly using LaTeX math ($...$) where relevant, and end with one targeted check-in question.",
          study_guide:
            "Produce a concise WASSCE Study Guide with Key Concepts, Core Formulas (in LaTeX $...$ or $$...$$), and Examiner Tips strictly from the student's topic and sources.",
          flashcards:
            'Return ONLY a valid JSON array (no markdown fences) of 6 sharp active-recall flashcards for the requested topic. Format: [{"front": string, "back": string, "tag": string}]. Use $...$ for math.',
          practice_quiz:
            "Create 4 WASSCE-style multiple choice questions (A-D) from the active sources, followed by an Answer Key with brief explanations.",
          guided_lesson:
            "Teach this topic as a structured 4-part Guided Lesson: 1) Core Intuition, 2) Key Rule/Formula (in LaTeX), 3) Worked Example, 4) Quick Check Question for the student to try.",
          podcast:
            "Write a lively, clear 2-minute solo audio study podcast script explaining this topic in spoken conversational English so a student can listen while revising. Use short spoken sentences with no markdown symbols.",
          true_false:
            "Create 5 rapid True or False misconception-check statements based on the topic, followed by the Answer Key with 1-sentence corrections.",
          knowledge_gaps:
            "Identify the 4 most common exam mistakes and conceptual gaps students make on this topic, and provide a crisp 2-line fix for each.",
          oral_mock:
            "Conduct a realistic Oral Mock Exam. Ask 1 probing spoken-style exam question at a time, or if the student answered, grade their response out of 10 with specific feedback and ask the next follow-up question.",
          written_mock:
            "Generate a structured WASSCE Written Mock Exam with 3 multi-part questions (with mark allocations like [4 marks]) and a clean marking scheme rubric at the end.",
          whiteboard_steps:
            'Return ONLY a valid JSON array (no markdown fences) of 4 to 5 visual whiteboard steps. Each object must have: {"title": string, "formula": string, "explanation": string, "highlight": string}. Keep formulas crisp and board-ready.',
          quiz_json:
            'Return ONLY a valid JSON array (no markdown fences) of 5 tailored multiple-choice exam questions specifically addressing what the student said they struggle with. Each object must have: {"id": string, "prompt": string, "options": [string, string, string, string], "correctIndex": 0|1|2|3, "explanation": string}. Use $...$ for math formulas.',
          daily_plan_json:
            'Return ONLY a valid JSON array (no markdown fences) of 4 focused daily study tasks tailored to what the student said they struggle with today. Each object must have: {"id": string, "title": string, "subjectId": "emaths"|"core_maths"|"biology"|"physics"|"economics"|"government"|"geography"|"crs", "estimatedMinutes": string, "focusCue": string}.',
        };

        const contextText = sources
          .map((s, idx) => `[Source ${idx + 1}: ${s.title} (${s.subject})]\n${s.content}`)
          .join("\n\n");

        const studentLine = body.student?.name
          ? `Student: ${body.student.name} (${body.student.formLevel ?? "SHS"}, ${body.student.programme ?? "SHS"}, ${body.student.school ?? "Ghana"}).`
          : "";

        const textPrompt = `ACTIVE NOTEBOOK SOURCES:\n${contextText || "General WASSCE curriculum."}\n\nSTUDENT REQUEST:\n${prompt || "Solve and teach this problem photo step by step."}`;

        const inputPayload = hasImage
          ? [
              { type: "text" as const, text: textPrompt },
              {
                type: "image" as const,
                data: body.imageBase64!,
                mime_type: body.imageMimeType || "image/jpeg",
              },
            ]
          : textPrompt;

        const interaction = await client.interactions.create({
          model: "gemini-helium",
          system_instruction:
            `You are EduClass AI, a calm, crystal-clear personal study tutor for Senior High School students preparing for exams. ` +
            `${studentLine} ${modeDirectives[mode]} Keep formatting clean and scannable.`,
          input: inputPayload,
        });

        const text = interaction.output_text?.trim();
        if (text) {
          return NextResponse.json({
            text,
            citations,
            model: "EduClass AI",
            live: true,
          });
        }
      } catch (err) {
        console.error("AI Tutor call failed, falling back to grounded synthesis:", err);
      }
    }

    const fallback = synthesizeGroundedAnswer(prompt || "Scanned problem", mode, sources, hasImage);
    return NextResponse.json({
      text: fallback,
      citations,
      model: "EduClass AI",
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
  hasImage: boolean,
): string {
  const cleanTopic = prompt.replace(/^(i can'?t do|help me with|test me on|quiz me on)\s+/i, "").trim() || "your topic";

  if (mode === "quiz_json") {
    return JSON.stringify([
      {
        id: "aiq_1",
        prompt: `When starting a problem on **${cleanTopic}**, what is the first high-mark step examiners check?`,
        options: [
          "Guess the numerical answer before writing steps",
          "State the governing rule, formula, or definition clearly before substituting values",
          "Skip units until the final check",
          "Round all intermediate numbers to 1 significant figure",
        ],
        correctIndex: 1,
        explanation: `For **${cleanTopic}**, examiners award method marks when you explicitly write the governing formula or principle before substituting.`,
      },
      {
        id: "aiq_2",
        prompt: `Which habit prevents the most common error while solving **${cleanTopic}** problems?`,
        options: [
          "Dropping negative signs during transposition",
          "Checking dimensions, units, and sign conventions at every substitution step",
          "Doing multi-step algebra mentally without writing lines",
          "Ignoring boundary or domain conditions",
        ],
        correctIndex: 1,
        explanation: "Keeping signs, brackets, and units explicit eliminates the majority of avoidable exam deductions.",
      },
      {
        id: "aiq_3",
        prompt: `If you get stuck midway through a **${cleanTopic}** question in an exam, what is the best recovery strategy?`,
        options: [
          "Leave the entire page blank",
          "Re-read the given values, list knowns vs. unknowns, and apply a simpler related identity",
          "Change the question numbers to easier ones",
          "Write only the final guess without working",
        ],
        correctIndex: 1,
        explanation: "Listing knowns vs. unknowns reveals which formula links the given data and secures partial method marks.",
      },
      {
        id: "aiq_4",
        prompt: `After obtaining a final answer in **${cleanTopic}**, how should you verify it before moving on?`,
        options: [
          "Substitute your result back into the original condition or check order of magnitude",
          "Assume the calculator cannot have entry errors",
          "Skip checking if time remains",
          "Erase your intermediate steps",
        ],
        correctIndex: 0,
        explanation: "Back-substitution or sanity-checking magnitude immediately catches sign or arithmetic slips.",
      },
    ]);
  }

  if (mode === "daily_plan_json") {
    const low = cleanTopic.toLowerCase();
    const subjectId = low.includes("bio") || low.includes("cell") || low.includes("osmosis")
      ? "biology"
      : low.includes("phys") || low.includes("motion") || low.includes("force")
        ? "physics"
        : low.includes("econ") || low.includes("demand")
          ? "economics"
          : low.includes("gov")
            ? "government"
            : low.includes("geo")
              ? "geography"
              : low.includes("crs") || low.includes("bible")
                ? "crs"
                : low.includes("core")
                  ? "core_maths"
                  : "emaths";

    return JSON.stringify([
      {
        id: `dt_${Date.now()}_1`,
        title: `Core concept breakdown: ${cleanTopic.slice(0, 48)}`,
        subjectId,
        estimatedMinutes: "15 min",
        focusCue: "Walk through intuition and governing formula in AI Studio.",
      },
      {
        id: `dt_${Date.now()}_2`,
        title: `Whiteboard worked derivation on ${cleanTopic.slice(0, 40)}`,
        subjectId,
        estimatedMinutes: "12 min",
        focusCue: "Watch each step drawn on the interactive board and sketch along.",
      },
      {
        id: `dt_${Date.now()}_3`,
        title: `Active-recall flashcards for ${cleanTopic.slice(0, 40)}`,
        subjectId,
        estimatedMinutes: "10 min",
        focusCue: "Flip through key definitions and formulas until 100% mastered.",
      },
      {
        id: `dt_${Date.now()}_4`,
        title: `Timed AI mastery quiz on ${cleanTopic.slice(0, 40)}`,
        subjectId,
        estimatedMinutes: "12 min",
        focusCue: "Test yourself under exam timing and close any remaining gaps.",
      },
    ]);
  }

  if (mode === "flashcards") {
    return JSON.stringify([
      {
        front: `What is the core principle behind **${cleanTopic}**?`,
        back: sources[0]?.content.split("\n").filter(Boolean)[0] ?? `Start by identifying the governing law or formula for **${cleanTopic}** and listing all known values.`,
        tag: "Core Rule",
      },
      {
        front: `What is the #1 mistake students make in **${cleanTopic}**?`,
        back: "Skipping intermediate setup steps, dropping negative signs, or rounding values before the final line.",
        tag: "Exam Trap",
      },
      {
        front: `How do you earn full method marks on a **${cleanTopic}** question?`,
        back: "Write the formula first, bracket every substituted value, show each transformation line, and include final units.",
        tag: "Marking Scheme",
      },
      {
        front: `Quick verification check for **${cleanTopic}**:`,
        back: "Substitute your answer back into the original equation or confirm the magnitude and units make physical sense.",
        tag: "Self-Check",
      },
    ]);
  }

  if (mode === "whiteboard_steps") {
    const p = prompt.toLowerCase();
    if (p.includes("pythagor") || p.includes("c equal to 5") || p.includes("triangle")) {
      return JSON.stringify([
        {
          title: "1. Identify the right triangle sides",
          formula: "a = 3,  b = 4,  c = ?",
          explanation: "The two shorter sides meeting at 90 degrees are a and b; the longest side opposite the right angle is the hypotenuse c.",
          highlight: "Hypotenuse c is always opposite 90°",
        },
        {
          title: "2. Write the Pythagorean Theorem",
          formula: "a² + b² = c²",
          explanation: "The sum of the squares of the two legs equals the square of the hypotenuse.",
          highlight: "a² + b² = c²",
        },
        {
          title: "3. Substitute and simplify",
          formula: "3² + 4² = c²  →  9 + 16 = 25",
          explanation: "Square each leg first before adding them together.",
          highlight: "c² = 25",
        },
        {
          title: "4. Take the positive square root",
          formula: "c = √25 = 5",
          explanation: "Since side length must be positive, c = 5 units.",
          highlight: "Final answer: c = 5",
        },
      ]);
    }
    return JSON.stringify([
      {
        title: "1. State the problem clearly",
        formula: prompt.slice(0, 60),
        explanation: "Identify every given quantity and the exact unknown you need to find.",
        highlight: "List knowns vs. unknowns first",
      },
      {
        title: "2. Choose the governing rule",
        formula: sources[0] ? `${sources[0].subject}: ${sources[0].title}` : "Core Formula / Principle",
        explanation: sources[0]?.content.slice(0, 140) || "Write down the standard syllabus formula before substituting values.",
        highlight: "Method marks start with the formula",
      },
      {
        title: "3. Work through step by step",
        formula: "Substitute → Simplify → Check units",
        explanation: "Show each algebraic or logical transformation cleanly on its own line.",
        highlight: "Never skip intermediate lines",
      },
      {
        title: "4. Verify your final result",
        formula: "Check reasonableness & units",
        explanation: "Confirm your answer matches the question's required units and significant figures.",
        highlight: "Box the final answer clearly",
      },
    ]);
  }

  if (mode === "socratic") {
    return `Let's work through **${hasImage ? "your scanned problem" : prompt}** together step by step.\n\n**Step 1 (Setup):** Before we calculate anything, write down what is given and what the question asks you to find.\n\n**Check-in question:** Which formula or principle from ${sources[0]?.title ?? "your notes"} connects the given values to the unknown? Reply with your first step and I'll guide you to the next one!`;
  }

  if (mode === "podcast") {
    const topic = sources[0]?.title ?? prompt;
    return `Welcome to your quick EduClass audio lesson on ${topic}. Let us break this down into three memorable ideas. First, always start by identifying the core principle before plugging in numbers. Second, watch out for the classic exam trap of dropping units or signs halfway through. Third, practice recalling the formula from memory without looking at your sheet. Take a breath, review the key example in your notes, and you will be ready for exam day.`;
  }

  if (mode === "true_false") {
    const title = sources[0]?.title ?? prompt;
    return `**Rapid True / False Check (${title})**\n\n1. **True or False:** Writing the governing formula before substituting numbers earns method marks even if arithmetic slips.\n2. **True or False:** Rounding intermediate values to 1 decimal place always gives the most accurate final answer.\n3. **True or False:** Diagrams should be labeled with units and direction arrows.\n\n**Answer Key:**\n1. **True** — Examiners award method marks for correct setup.\n2. **False** — Keep full precision until the final line.\n3. **True** — Clear labels prevent lost marks.`;
  }

  if (mode === "knowledge_gaps") {
    const title = sources[0]?.title ?? prompt;
    return `**Top Knowledge Gaps to Close in ${title}**\n\n1. **Premature rounding:** Rounding intermediate steps shifts final answers outside the tolerance band. *Fix: Store full calculator values until the last line.*\n2. **Missing sign checks:** Dropping negative signs during expansion or transposition. *Fix: Bracket negative substitutions every time.*\n3. **Skipping justification:** Stating a theorem result without naming the rule. *Fix: Add a 3-word reason beside each geometric or algebraic step.*`;
  }

  if (mode === "oral_mock") {
    const title = sources[0]?.title ?? prompt;
    return `**Oral Mock Examiner (${title})**\n\nExplain in your own words: **What is the core principle behind ${prompt}, and how would you verify your answer under exam conditions?**\n\nSpeak or type your answer below — I will grade it out of 10 and give you immediate examiner feedback.`;
  }

  if (mode === "written_mock") {
    const title = sources[0]?.title ?? prompt;
    return `**Timed Written Mock Exam (${title})**\n\n**Question 1 [4 marks]:** State the main definition or governing law from *${title}* and give one practical example.\n**Question 2 [6 marks]:** Solve a two-step application problem showing all working and units clearly.\n**Question 3 [5 marks]:** Identify and correct a common mistake students make when applying this concept.\n\n*Type your answers or submit them to EduClass AI for full rubric grading.*`;
  }

  if (mode === "guided_lesson") {
    const s = sources[0];
    return `### Guided Lesson: ${s?.title ?? prompt}\n\n**1. Core Intuition:** Understand *why* the rule works before memorizing symbols.\n**2. Key Principle:** ${s?.content.split("\n").filter(Boolean)[0] ?? "Break complex questions into known sub-steps."}\n**3. Exam Strategy:** State the formula, substitute carefully, and verify units.\n**4. Your Turn:** Try explaining the first step in your own words below!`;
  }

  if (sources.length === 0) {
    return "Select at least one study PDF or upload your own notes in the Sources panel so EduClass AI can ground its answers in your material.";
  }

  if (mode === "study_guide") {
    const blocks = sources.slice(0, 3).map((s) => {
      const snippet = s.content.split("\n").filter(Boolean).slice(0, 3).join("\n• ");
      return `### ${s.title} (${s.subject})\n• ${snippet}`;
    });
    return `Here is your Study Guide synthesized from ${sources.length} active source(s):\n\n${blocks.join("\n\n")}`;
  }

  if (mode === "practice_quiz") {
    const first = sources[0];
    return `Practice Check grounded in **${first.title}** (${first.subject}):\n\n**Q1.** Based on *${first.title}*, which statement matches the marking scheme?\nA. Skipping intermediate theorem steps is acceptable\nB. Every calculation step should cite the governing rule or formula\nC. Units and axis labels are optional\nD. Approximations should replace exact rules\n\n**Answer Key:** **B**: ${first.content.slice(0, 220)}`;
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
  return `Grounded in **${best.title}** (${best.subject}):\n\n${lines.join("\n\n")}\n\nTry switching to **Socratic Tutor**, **Guided Lesson**, **Podcast**, or **Mock Exam** using the tools above.`;
}
