import { useState, useEffect, useRef, type PointerEvent } from "react";
import { pages } from "@/lib/toolkit";

function download(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}
export function Board() {
  const ref = useRef<HTMLCanvasElement>(null);
  const history = useRef<ImageData[]>([]);
  const pen = useRef<number | null>(null);
  const [gold, toggle] = useState(false);
  function draw(e: PointerEvent<HTMLCanvasElement>, start = false) {
    const c = e.currentTarget,
      ctx = c.getContext("2d")!;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * c.width) / rect.width,
      y = ((e.clientY - rect.top) * c.height) / rect.height;
    if (start) {
      c.setPointerCapture(e.pointerId);
      pen.current = e.pointerId;
      history.current.push(ctx.getImageData(0, 0, c.width, c.height));
      if (history.current.length > 10) history.current.shift();
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    if (pen.current !== e.pointerId) return;
    ctx.lineWidth = gold ? 10 : 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = gold ? "#f6b42c" : "#161616";
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
  }
  function clear() {
    const c = ref.current!;
    c.getContext("2d")!.fillStyle = "white";
    c.getContext("2d")!.fillRect(0, 0, c.width, c.height);
    history.current = [];
  }
  useEffect(clear, []);
  return (
    <>
      <canvas
        ref={ref}
        width="900"
        height="800"
        className="w-full touch-none rounded-xl border border-line"
        aria-label="Drawing area"
        onPointerDown={(e) => draw(e, true)}
        onPointerMove={(e) => draw(e)}
        onLostPointerCapture={() => (pen.current = null)}
      />
      <div className="grid grid-cols-2 gap-2">
        <button aria-pressed={gold} onClick={() => toggle(!gold)}>
          Gold pen
        </button>
        <button
          onClick={() => {
            const last = history.current.pop();
            if (last) ref.current!.getContext("2d")!.putImageData(last, 0, 0);
          }}
        >
          Undo
        </button>
        <button onClick={clear}>Clear</button>
        <button onClick={() => download(ref.current!.toDataURL(), "board.png")}>Save PNG</button>
      </div>
    </>
  );
}
export function MindMap({ seed }: { seed: string }) {
  const [text, set] = useState("");
  useEffect(() => set(seed || "Water cycle\nEvaporation\nCondensation\nPrecipitation"), [seed]);
  const [title, ...lines] = text
    .split(/\n+|(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const [focus, choose] = useState(-1);
  return (
    <>
      <p>Put the topic first, then add one idea per line. Tap a branch to expand it.</p>
      <textarea
        aria-label="Map notes"
        rows={4}
        value={text}
        onChange={(e) => {
          set(e.target.value);
          choose(-1);
        }}
      />
      {title && (
        <div className="grid justify-items-center overflow-hidden rounded-2xl bg-gold-wash p-4">
          <strong className="max-w-full rounded-2xl bg-ink p-3 text-bg wrap-anywhere">
            {title.slice(0, 120)}
          </strong>
          <div className="h-6 w-px bg-ink" />
          <div className="grid w-full grid-cols-2 gap-2 border-t border-ink pt-2">
            {lines.slice(0, 12).map((line, i) => (
              <button
                key={i}
                aria-pressed={focus === i}
                className="text-sm wrap-anywhere"
                onClick={() => choose(focus === i ? -1 : i)}
              >
                {focus === i || line.length <= 35 ? line : line.slice(0, 35) + "…"}
              </button>
            ))}
          </div>
        </div>
      )}
      {lines.length > 12 && <p>Showing the first 12 branches.</p>}
    </>
  );
}

export function Pdf() {
  const [files, set] = useState<File[]>([]),
    [range, edit] = useState(""),
    [status, tell] = useState(""),
    [busy, wait] = useState(false);
  async function exportPdf(compress: boolean) {
    wait(true);
    tell("Preparing pages…");
    try {
      if (files.reduce((n, f) => n + f.size, 0) > 40 * 1024 * 1024) throw Error("Choose up to 40 MB.");
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const file of files) {
        const data = await file.arrayBuffer();
        const doc = await PDFDocument.load(data);
        const selected = pages(range, doc.getPageCount());
        if (!selected)
          throw Error("Check the page range for " + file.name + " (" + doc.getPageCount() + " pages).");
        if (!compress) {
          for (const page of await out.copyPages(doc, selected)) out.addPage(page);
          continue;
        }
        if (selected.length + out.getPageCount() > 60) throw Error("Compress up to 60 pages at once.");
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({ data });
        try {
          const source = await task.promise;
          for (const i of selected) {
            tell("Rendering page " + (i + 1) + "…");
            const page = await source.getPage(i + 1);
            const { width, height } = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: Math.min(2, 1400 / Math.max(width, height)) });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, viewport }).promise;
            const image = await out.embedJpg(canvas.toDataURL("image/jpeg", 0.68));
            out.addPage([width, height]).drawImage(image, { width, height });
            page.cleanup();
          }
        } finally {
          await task.destroy();
        }
      }
      const bytes = await out.save({ useObjectStreams: true });
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
      download(url, "study-pages.pdf");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      tell(out.getPageCount() + " pages · " + (bytes.length / 1024).toFixed(0) + " KB");
    } catch (e) {
      tell(
        e instanceof Error && /^(Check|Choose|Compress)/.test(e.message)
          ? e.message
          : "Cannot read this PDF. Try an unlocked file.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>Choose one PDF to extract pages or several to merge in file order. Files stay on this device.</p>
      <input
        aria-label="PDF files"
        type="file"
        accept="application/pdf"
        multiple
        disabled={busy}
        onChange={(e) => {
          set(Array.from(e.target.files ?? []));
          tell("");
        }}
      />
      <label>
        Pages from each file
        <input
          placeholder="All pages, or 1-3, 5"
          value={range}
          disabled={busy}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <button disabled={!files.length || busy} onClick={() => exportPdf(false)}>
        Download PDF
      </button>
      <p>
        For scans only, compression turns pages into images. Text will no longer be selectable and file size may
        increase.
      </p>
      <button disabled={!files.length || busy} onClick={() => exportPdf(true)}>
        Compress scans
      </button>
      <p role="status">{status}</p>
    </>
  );
}
