"use client";
import { useEffect, useRef, useState } from "react";
import { FILE_KINDS, sizeText } from "@/lib/file-kinds";
import { officeText } from "@/lib/office";
import { TutorProblem } from "@/lib/problem";
import { fetchFile } from "@/lib/uploads";
import { Problem, Sheet, Thinking } from "./ui";

export interface Shown {
  id: string;
  name: string;
  kind: string;
  size: number;
}
const PAGES = 15;

/** Shows a file without leaving the app. Nothing in the file is ever run as a page. */
export function FilePreview({ file, onClose, children }: { file: Shown | null; onClose: () => void; children?: React.ReactNode }) {
  return (
    <Sheet open={!!file} onClose={onClose} title={file?.name ?? ""}>
      {file && (
        <div className="grid gap-4">
          <Inside key={file.id + file.size} file={file} />
          <div className="flex flex-wrap gap-2">
            <a href={`/api/files/${file.id}`} download={file.name} className="press inline-flex min-h-12 items-center rounded-full bg-wash px-5 font-semibold hover:bg-press">
              Download · {sizeText(file.size)}
            </a>
            {children}
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Inside({ file }: { file: Shown }) {
  const view = FILE_KINDS[file.kind]?.view;
  const [text, setText] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const pages = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!view || view === "image") return;
    let live = true;
    let stop = () => {};
    void (async () => {
      try {
        const real = await fetchFile(file);
        if (!live) return;
        if (view === "pdf") {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
          const task = pdfjs.getDocument({
            data: await real.arrayBuffer(),
            wasmUrl: "/pdfjs/wasm/",
            standardFontDataUrl: "/pdfjs/standard_fonts/",
            cMapUrl: "/pdfjs/cmaps/",
            iccUrl: "/pdfjs/iccs/",
          });
          stop = () => void task.destroy();
          const pdf = await task.promise.catch(() => null);
          if (!pdf) return live && setProblem("We could not show this PDF. Download it to open it.");
          const width = Math.min(1000, (pages.current?.clientWidth ?? 400) * Math.min(2, devicePixelRatio));
          for (let n = 1; live && n <= Math.min(pdf.numPages, PAGES); n++) {
            const page = await pdf.getPage(n);
            const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.className = "w-full rounded-xl border border-line";
            canvas.setAttribute("role", "img");
            canvas.setAttribute("aria-label", `Page ${n}`);
            await page.render({ canvas, viewport }).promise;
            if (!live) return;
            pages.current?.append(canvas);
            setReady(true);
          }
          if (pdf.numPages > PAGES) setNote(`Showing the first ${PAGES} of ${pdf.numPages} pages. Download it to see the rest.`);
          return;
        }
        const words = view === "text" ? await real.text() : await officeText(await real.arrayBuffer(), file.kind as "docx" | "pptx");
        if (!live) return;
        setText(words.slice(0, 60_000).replace(/\[Page (\d+)\]/g, "Slide $1"));
        if (view === "words") setNote("This shows the words only. Download it to see the pictures and layout.");
      } catch (err) {
        if (live) setProblem(err instanceof TutorProblem ? err.message : "We could not show this file. Download it to open it.");
      }
    })();
    return () => {
      live = false;
      stop();
    };
  }, [file, view]);

  if (problem) return <Problem text={problem} />;
  if (!view) return <p className="text-ink-2">Download this file to open it in {FILE_KINDS[file.kind]?.name ?? "another app"}.</p>;
  // eslint-disable-next-line @next/next/no-img-element -- private and never stored, so it cannot go through the image server
  if (view === "image") return <img src={`/api/files/${file.id}?view=1`} alt={file.name} className="max-h-[60dvh] w-full rounded-2xl bg-wash object-contain" onError={() => setProblem("We could not show this picture.")} />;
  return (
    <>
      {view === "pdf" ? (
        <div ref={pages} className="grid max-h-[60dvh] gap-3 overflow-y-auto" tabIndex={0} aria-label="Pages">
          {!ready && <Thinking label="Opening the file" />}
        </div>
      ) : text === null ? (
        <Thinking label="Opening the file" />
      ) : (
        <p tabIndex={0} className="max-h-[60dvh] overflow-y-auto rounded-2xl bg-wash p-4 whitespace-pre-wrap wrap-anywhere">
          {text || "This file has no words in it."}
        </p>
      )}
      {note && <p className="text-[15px] text-ink-2">{note}</p>}
    </>
  );
}
