"use client";

import { bloodNormalizeNotes } from "./blood-wasm";
import { officeText } from "./office";
import { PhotoFile, readPages, TutorProblem } from "./tutor";

export const MAX_TEXT = 200_000;
const MAX_PAGES = 80;
const MAX_SCANNED = 24;
const PER_REQUEST = 4;
const MAX_FILE = 40 * 1024 * 1024;

export interface ReadResult {
  text: string;
  from: "pdf" | "photo" | "note";
  /** Set when only part of the file was read */
  note?: string;
}
type Progress = (label: string) => void;

export const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,application/pdf,text/plain,image/jpeg,image/png,image/webp";

function toPhoto(canvas: HTMLCanvasElement, quality = 0.72): PhotoFile {
  return { data: canvas.toDataURL("image/jpeg", quality).split(",")[1], mimeType: "image/jpeg" };
}

async function drawImage(file: File, longest: number): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new TutorProblem(`${file.name} is not a photo we can open. Try a JPG or PNG.`);
  }
  const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; // transparent PNGs would turn black as JPEG
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** A photo ready to send to the tutor, plus a tiny preview for the chat history. */
export async function preparePhoto(file: File): Promise<{ photo: PhotoFile; preview: string }> {
  const full = await drawImage(file, 1600);
  const small = document.createElement("canvas");
  const scale = Math.min(1,320/Math.max(full.width,full.height));
  small.width = Math.max(1, Math.round(full.width*scale));
  small.height = Math.max(1, Math.round(full.height*scale));
  small.getContext("2d")!.drawImage(full,0,0,small.width,small.height);
  const preview = small.toDataURL("image/webp", 0.6);
  return { photo: toPhoto(full, 0.8), preview: preview.startsWith("data:image/webp") ? preview : small.toDataURL("image/jpeg",0.6) };
}

async function readInBatches(count: number, page: (i: number) => Promise<PhotoFile>, onProgress: Progress) {
  const parts: string[] = [];
  for (let i = 0; i < count; i += PER_REQUEST) {
    onProgress(count === 1 ? "Reading your page" : `Reading page ${i + 1} of ${count}`);
    const batch: PhotoFile[] = [];
    for (let j = i; j < Math.min(i + PER_REQUEST, count); j++) batch.push(await page(j));
    parts.push(await readPages(batch, i + 1));
  }
  return parts.join("\n\n").trim();
}

async function readPdf(file: File, onProgress: Progress): Promise<ReadResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    wasmUrl: "/pdfjs/wasm/",
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    cMapUrl: "/pdfjs/cmaps/",
    iccUrl: "/pdfjs/iccs/",
  });
  let pdf;
  try {
    pdf = await task.promise;
  } catch (err) {
    throw new TutorProblem(
      (err as Error)?.name === "PasswordException"
        ? "This PDF is locked with a password. Save an unlocked copy and try again."
        : "We could not open this PDF. It may be damaged.",
    );
  }

  try {
    const count = Math.min(pdf.numPages, MAX_PAGES);
    const pages: string[] = [];
    for (let n = 1; n <= count; n++) {
      if (n % 5 === 1) onProgress(`Opening page ${n} of ${count}`);
      const content = await (await pdf.getPage(n)).getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
        .join("")
        .replace(/[ \t]+/g, " ")
        .trim();
      pages.push(text);
    }
    const letters = pages.join("").length;
    if (letters >= Math.max(80, count * 40)) {
      const joined = pages.map((t, i) => `[Page ${i + 1}]\n${t}`).join("\n\n");
      const text = bloodNormalizeNotes(joined) ?? joined;
      const cut = pdf.numPages > count || text.length > MAX_TEXT;
      return {
        text: text.slice(0, MAX_TEXT),
        from: "pdf",
        note: cut ? "This file is long, so we read the first part of it. Split it by chapter to add the rest." : undefined,
      };
    }

    // Almost no text means the pages are photographs, so read them by sight.
    const scanned = Math.min(count, MAX_SCANNED);
    const text = await readInBatches(
      scanned,
      async (i) => {
        const page = await pdf.getPage(i + 1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 1500 / Math.max(base.width, base.height) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        return toPhoto(canvas, 0.65);
      },
      onProgress,
    );
    return {
      text: text.slice(0, MAX_TEXT),
      from: "pdf",
      note: pdf.numPages > scanned ? `These are scanned pages, so we read the first ${scanned}.` : undefined,
    };
  } finally {
    void task.destroy();
  }
}

/** Turns whatever the student picked into text the tutor can teach from. */
export async function readFiles(files: File[], onProgress: Progress): Promise<ReadResult> {
  const first = files[0];
  if (!first) throw new TutorProblem("Choose a file first.");
  if (files.some((f) => f.size > MAX_FILE)) throw new TutorProblem("That file is over 40 MB. Try a smaller one.");

  let result: ReadResult;
  if (files.every((f) => f.type.startsWith("image/"))) {
    if (files.length > MAX_SCANNED) throw new TutorProblem(`Add up to ${MAX_SCANNED} photos at a time.`);
    const text = await readInBatches(files.length, async (i) => toPhoto(await drawImage(files[i], 1600), 0.7), onProgress);
    result = { text: text.slice(0, MAX_TEXT), from: "photo" };
  } else if (files.length > 1) {
    throw new TutorProblem("Add documents one at a time. Photos can be added together.");
  } else if (first.type === "application/pdf" || /\.pdf$/i.test(first.name)) {
    onProgress("Opening your PDF");
    result = await readPdf(first, onProgress);
  } else if (/\.(docx|pptx)$/i.test(first.name)) {
    const slides = /\.pptx$/i.test(first.name);
    onProgress(slides ? "Reading your slides" : "Reading your document");
    let text;
    try {
      text = await officeText(await first.arrayBuffer(), slides ? "pptx" : "docx");
    } catch {
      throw new TutorProblem("We could not open this file. Save it as a PDF and try that.");
    }
    result = {
      text: text.slice(0, MAX_TEXT),
      from: slides ? "pdf" : "note",
      note: text.length > MAX_TEXT ? "This file is long, so we kept the first part." : undefined,
    };
  } else if (first.type.startsWith("text/") || /\.(txt|md)$/i.test(first.name)) {
    const text = (await first.text()).trim();
    result = {
      text: text.slice(0, MAX_TEXT),
      from: "note",
      note: text.length > MAX_TEXT ? "This note is long, so we kept the first part." : undefined,
    };
  } else {
    throw new TutorProblem("That file type is not supported. Use a PDF, Word, PowerPoint, photos or a text file.");
  }
  if (result.text.replace(/\[(Page \d+|unclear)\]|\s/g, "").length < 40) {
    throw new TutorProblem("We could not find enough readable text. Try a clearer photo.");
  }
  return result;
}
