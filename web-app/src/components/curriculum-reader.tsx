"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useRouter } from "next/navigation";
import { Button, Field, Problem, Thinking } from "./ui";
import { newId, vault } from "@/lib/vault";
import { portal, root, titleOf, type Resource } from "@/lib/curriculum";

export default function Reader({ item,initialPage=1 }: { item: Resource;initialPage?:number }) {
  const router = useRouter();
  const [pdf, ready] = useState<PDFDocumentProxy | null>(null);
  const [page, turn] = useState(1),
    [zoom, scaleBy] = useState(1),
    [issue, warn] = useState(""),
    [busy, wait] = useState(false);
  const [source, setSource] = useState(item.paths[0]);
  useEffect(()=>{if(pdf)turn(Math.max(1,Math.min(initialPage,pdf.numPages)))},[initialPage,pdf]);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let disposed = false,
      task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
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
      if (!disposed) warn("This PDF could not open here. Try the source link or browse the Ministry page.");
    });
    return () => {
      disposed = true;
      void task?.destroy();
    };
  }, [source]);
  useEffect(() => {
    if (!pdf) return;
    let cancelled = false,
      render: import("pdfjs-dist").RenderTask | undefined;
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
      if (!cancelled) warn("Could not display this page. Try the original PDF.");
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [page, pdf, zoom]);
  async function save(doc: PDFDocumentProxy, from: number, to: number) {
    wait(true);
    warn("");
    try {
      const pages = [];
      for (let n = from; n <= to; n++) {
        const content = await (await doc.getPage(n)).getTextContent();
        const text = content.items
          .map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : " ") : ""))
          .join("")
          .trim();
        if (text) pages.push("[Page " + n + "]\n" + text);
      }
      if (!pages.length)
        return warn("These pages have no selectable text. Download the PDF and use Add notes for scanned pages.");
      const text = pages.join("\n\n");
      if (text.length > 200000) return warn("Choose fewer pages. This excerpt is too long.");
      if (!canvas.current) return;
      const id = newId();
      vault.put("material", id, {
        title: titleOf(item) + " · pp. " + from + "–" + to,
        subjectId: item.subject,
        text,
        from: "pdf",
        createdAt: Date.now(),
        topicsReady: false,
        curriculumPath: source,
        ...(pages.length < to - from + 1 ? { notice: "Some pages had no selectable text and were skipped." } : {}),
      });
      router.push("/app/library/" + id);
    } catch {
      warn("Could not save these pages. Try a smaller range.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap gap-4 text-sm font-semibold underline">
        <a href={root + source} target="_blank" rel="noreferrer">
          Original PDF ↗
        </a>
        <a
          href={item.year ? portal + "year" + item.year + "/" : "https://nacca.gov.gh/secondary-education-curriculum/"}
          target="_blank"
          rel="noreferrer"
        >
          Ministry page ↗
        </a>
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
      {!pdf && !issue && <Thinking label="Opening PDF" />}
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
                turn(Number(new FormData(e.currentTarget).get("page")));
              }}
            >
              <input
                className="w-14 rounded-lg bg-wash py-2 text-center"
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
            <button className="min-h-11 px-2 underline" onClick={() => scaleBy(zoom === 1 ? 2 : 1)}>
              {zoom === 1 ? "Zoom" : "Fit"}
            </button>
          </div>
          <div key={page} className="max-h-[48dvh] overflow-auto rounded-xl border border-line">
            <canvas ref={canvas} className="max-w-none" style={{ width: zoom * 100 + "%" }} aria-label={"PDF page " + page} />
          </div>
          <FindPage key={source} doc={pdf} page={page} turn={turn} />
          <form
            key={"save" + page}
            className="grid grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const from = Number(f.get("from")),
                to = Number(f.get("to"));
              if (to < from || to - from >= 30) return warn("Select 1 to 30 consecutive pages.");
              void save(pdf, from, to);
            }}
          >
            <Field label="From page" type="number" name="from" defaultValue={page} min={1} max={pdf.numPages} required />
            <Field label="To page" type="number" name="to" defaultValue={page} min={1} max={pdf.numPages} required />
            <Button className="col-span-2" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save text to my notes"}
            </Button>
          </form>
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
