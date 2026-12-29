"use client";

/**
 * Real client-side PDF text extractor using pdfjs-dist (dynamically imported so
 * initial page loads stay lightweight). Falls back cleanly if a PDF is image-only.
 */
export async function extractPdfTextFromFile(file: File): Promise<string> {
  if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) {
    return (await file.text()).slice(0, 60000);
  }

  try {
    const pdfjs = await import("pdfjs-dist");
    if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
    }

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const maxPages = Math.min(pdf.numPages, 25);
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .filter(Boolean);
      const joined = strings.join(" ").replace(/\s+/g, " ").trim();
      if (joined) {
        pages.push(`[Page ${pageNum}]\n${joined}`);
      }
    }

    const combined = pages.join("\n\n").trim();
    if (combined.length >= 30) {
      return combined.slice(0, 60000);
    }
  } catch {
    // Fallback below
  }

  return `Uploaded PDF "${file.name}" (${Math.round(file.size / 1024)} KB). This file appears to be scanned images; snap a photo of a specific question in AI Studio to solve it step by step.`;
}
