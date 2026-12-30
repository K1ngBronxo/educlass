"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useRouter } from "next/navigation";
import { Button, Problem, Thinking } from "./ui";
import { useProfile, useSession } from "@/lib/session";
import { addTopic } from "@/lib/tutor";
import { vault } from "@/lib/vault";
import { titleOf, type Resource } from "@/lib/curriculum";

const WATERMARK_TILES = Array.from({ length: 9 }, (_, i) => i);

export default function Reader({ item, initialPage = 1 }: { item: Resource; initialPage?: number }) {
  const router = useRouter();
  const profile = useProfile();
  const { session, username } = useSession();
  const [pdf, ready] = useState<PDFDocumentProxy | null>(null);
  const [page, turn] = useState(1);
  const [zoom, scaleBy] = useState(1);
  const [issue, warn] = useState("");
  const [source, setSource] = useState(item.paths[0]);
  useEffect(() => {
    if (pdf) turn(Math.max(1, Math.min(initialPage, pdf.numPages)));
  }, [initialPage, pdf]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    async function open() {
      const lib = await import("pdfjs-dist");
      if (disposed) return;
      lib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      task = lib.getDocument({
        url: "/api/curriculum?file=" + encodeURIComponent(source),
        disableAutoFetch: true,
        disableStream: true,
        rangeChunkSize: 256 * 1024,
        wasmUrl: "/pdfjs/wasm/",
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        cMapUrl: "/pdfjs/cmaps/",
        iccUrl: "/pdfjs/iccs/",
      });
      const doc = await task.promise;
      if (!disposed) ready(doc);
    }
    void open().catch(() => {
      if (!disposed) warn("This curriculum reader could not load right now. Please try again in a moment.");
    });
    return () => {
      disposed = true;
      void task?.destroy();
    };
  }, [source]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let render: import("pdfjs-dist").RenderTask | undefined;
    async function draw(doc: PDFDocumentProxy) {
      const sheet = await doc.getPage(page);
      if (cancelled || !canvas.current) return;
      const c = canvas.current;
      const base = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({
        scale: Math.min(2200 / Math.max(base.width, base.height), (1000 * zoom) / base.width),
      });
      c.width = viewport.width;
      c.height = viewport.height;
      render = sheet.render({ canvas: c, viewport });
      await render.promise;
    }
    void draw(pdf).catch(() => {
      if (!cancelled) warn("Could not display this page right now. Try another page or reload.");
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [page, pdf, zoom]);

  const readerTag = username ? `@${username}` : profile.name || session?.name || "Student";
  const watermark = `EduClass · Protected Reader · ${readerTag}`;
  const studyTitle = item.topics[0] || titleOf(item);
  const topicSummary = `${titleOf(item)}${pdf ? ` (page ${page} of ${pdf.numPages})` : ""}${
    item.topics.length ? ` · Topics: ${item.topics.slice(0, 6).join(", ")}` : ""
  }`;

  function ensureTopicStub(): string {
    const existing = vault
      .all("topic")
      .find(
        (t) =>
          t.subjectId === item.subject &&
          t.title.trim().toLowerCase() === studyTitle.trim().toLowerCase(),
      );
    if (existing) {
      vault.patch("topic", existing.id, { asked: true, summary: topicSummary.slice(0, 280) });
      return existing.id;
    }
    return addTopic({
      title: studyTitle,
      summary: topicSummary.slice(0, 280),
      subjectId: item.subject,
      asked: true,
      ...(item.year ? { curriculumYear: item.year } : {}),
    });
  }

  function practiceCustomQuiz() {
    try {
      sessionStorage.setItem(
        "educlass:custom-quiz-seed",
        JSON.stringify({
          subjectId: item.subject,
          topic: titleOf(item),
          notes: `Official Ghana SHS curriculum reference: ${topicSummary}. Focus on core concepts, worked applications, and WASSCE-style questions.`,
        }),
      );
    } catch {}
    router.push("/app/studio/custom-quiz");
  }

  function askAiTutor() {
    ensureTopicStub();
    router.push(`/app/tutor?topic=${encodeURIComponent(studyTitle)}`);
  }

  return (
    <div
      className="grid min-w-0 grid-cols-1 gap-4 select-none"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-wash px-3.5 py-2.5 text-[13px] text-ink-2">
        <span>
          Ministry of Education / NaCCA Curriculum Reference{item.year ? ` · SHS Year ${item.year}` : ""} · Protected Reader
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="md" onClick={practiceCustomQuiz}>
          Practice this topic (Custom Quiz)
        </Button>
        <Button size="md" look="soft" onClick={askAiTutor}>
          Ask AI Tutor
        </Button>
      </div>

      {item.paths.length > 1 && (
        <select
          className="rounded-xl bg-wash p-3"
          aria-label="File version"
          value={source}
          onChange={(e) => {
            ready(null);
            turn(1);
            warn("");
            setSource(e.target.value);
          }}
        >
          {item.paths.map((path, i) => (
            <option key={path} value={path}>
              {path.slice(0, 7)} · File {i + 1}
            </option>
          ))}
        </select>
      )}
      {issue && <Problem text={issue} />}
      {!pdf && !issue && <Thinking label="Opening protected reader" />}
      {pdf && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
            <Button look="soft" disabled={page <= 1} onClick={() => turn(page - 1)}>
              Back
            </Button>
            <form
              key={page}
              onSubmit={(e) => {
                e.preventDefault();
                turn(Math.max(1, Math.min(pdf.numPages, Number(new FormData(e.currentTarget).get("page")) || 1)));
              }}
            >
              <input
                className="w-14 rounded-lg bg-wash py-2 text-center select-text"
                aria-label="Page number"
                name="page"
                inputMode="numeric"
                type="number"
                min={1}
                max={pdf.numPages}
                required
                defaultValue={page}
              />{" "}
              / {pdf.numPages}
              <button className="ml-2 underline">Go</button>
            </form>
            <Button look="soft" disabled={page >= pdf.numPages} onClick={() => turn(page + 1)}>
              Next
            </Button>
            <button type="button" className="min-h-11 px-2 underline" onClick={() => scaleBy(zoom === 1 ? 2 : 1)}>
              {zoom === 1 ? "Zoom" : "Fit"}
            </button>
          </div>
          <div
            key={page}
            className="max-h-[54dvh] overflow-auto rounded-xl border border-line bg-bg select-none"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
          >
            <div className="relative inline-block min-w-full">
              <canvas
                ref={canvas}
                className="block max-w-none pointer-events-none select-none"
                style={{ width: zoom * 100 + "%" }}
                aria-label={"Protected curriculum page " + page}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center overflow-hidden select-none"
              >
                {WATERMARK_TILES.map((tile) => (
                  <span
                    key={tile}
                    className="-rotate-24 text-[12px] font-semibold tracking-wide whitespace-nowrap text-ink opacity-[0.09] sm:text-[14px]"
                  >
                    {watermark}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <FindPage key={source} doc={pdf} page={page} turn={turn} />
        </>
      )}
    </div>
  );
}

function FindPage({ doc, page, turn }: { doc: PDFDocumentProxy; page: number; turn: (n: number) => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const token = useRef(0);
  useEffect(
    () => () => {
      token.current++;
    },
    [],
  );
  async function find(q: string) {
    const id = ++token.current;
    setBusy(true);
    try {
      for (let i = 0; i < doc.numPages; i++) {
        const n = ((page + i) % doc.numPages) + 1;
        setStatus("Checking page " + n);
        const content = await (await doc.getPage(n)).getTextContent();
        if (id !== token.current) return;
        const body = content.items
          .map((t) => ("str" in t ? t.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .toLowerCase();
        if (body.includes(q)) {
          turn(n);
          setStatus("Found on page " + n);
          return;
        }
      }
      setStatus("No match in selectable text.");
    } catch {
      if (id === token.current) setStatus("Search interrupted. Try again.");
    } finally {
      if (id === token.current) setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) {
          token.current++;
          setBusy(false);
          setStatus("");
          return;
        }
        const q = String(new FormData(e.currentTarget).get("q")).trim().toLowerCase();
        if (q) void find(q);
      }}
    >
      <div className="flex gap-2">
        <input
          aria-label="Find in PDF"
          className="min-w-0 flex-1 rounded-xl bg-wash px-3"
          name="q"
          placeholder="Find in PDF"
          readOnly={busy}
          required
        />
        <Button look="soft" type="submit">
          {busy ? "Stop" : "Find next"}
        </Button>
      </div>
      <p className="mt-1 text-xs text-ink-2" role="status">
        {status || "Search may load the full book."}
      </p>
    </form>
  );
}
