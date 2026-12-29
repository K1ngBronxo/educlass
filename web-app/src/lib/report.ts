"use client";

/**
 * Makes a PDF in the browser. Each page is drawn as a picture first, so names written with
 * Ɛ, Ɔ or any other letter come out right without shipping a font file.
 */
export interface Report {
  title: string;
  lines: string[];
  /** Column widths are shares of the page */
  tables: { name?: string; widths: number[]; rows: string[][]; note?: string }[];
}
const W = 1240;
const H = 1754;
const EDGE = 90;

function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (let word of para.split(/\s+/)) {
      while (g.measureText(word).width > width && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--;
        if (line) out.push(line);
        line = "";
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

function draw(report: Report): HTMLCanvasElement[] {
  const pages: HTMLCanvasElement[] = [];
  const family = getComputedStyle(document.body).fontFamily;
  let g!: CanvasRenderingContext2D;
  let y = 0;
  const add = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    g.textBaseline = "top";
    pages.push(c);
    y = EDGE;
  };
  const font = (size: number, weight = 400, colour = "#111") => {
    g.font = `${weight} ${size}px ${family}`;
    g.fillStyle = colour;
  };
  add();
  g.fillStyle = "#f6b42c";
  g.fillRect(EDGE, y, 70, 10);
  y += 34;
  font(46, 700);
  for (const l of wrap(g, report.title, W - EDGE * 2)) {
    g.fillText(l, EDGE, y);
    y += 56;
  }
  y += 6;
  font(24, 400, "#444");
  for (const l of report.lines.flatMap((t) => wrap(g, t, W - EDGE * 2))) {
    g.fillText(l, EDGE, y);
    y += 34;
  }
  for (const t of report.tables) {
    y += 40;
    if (y > H - 300) add();
    if (t.name) {
      font(30, 700);
      g.fillText(t.name, EDGE, y);
      y += 50;
    }
    const total = t.widths.reduce((a, b) => a + b, 0);
    const widths = t.widths.map((w) => (w / total) * (W - EDGE * 2));
    const row = (cells: string[], head: boolean) => {
      font(head ? 21 : 22, head ? 600 : 400, head ? "#444" : "#111");
      const lines = cells.map((c, i) => wrap(g, c, widths[i] - 16).slice(0, 12));
      const tall = Math.max(...lines.map((l) => l.length)) * 29 + 20;
      if (y + tall > H - EDGE - 30) {
        add();
        if (!head) row(t.rows[0], true);
        font(22);
      }
      let x = EDGE;
      lines.forEach((cell, i) => {
        cell.forEach((l, n) => g.fillText(l, x, y + 10 + n * 29));
        x += widths[i];
      });
      y += tall;
      g.fillStyle = head ? "#111" : "#ddd";
      g.fillRect(EDGE, y - 1, W - EDGE * 2, head ? 2 : 1);
    };
    t.rows.forEach((r, i) => row(r, i === 0));
    if (t.note) {
      y += 14;
      font(20, 400, "#444");
      for (const l of wrap(g, t.note, W - EDGE * 2)) {
        g.fillText(l, EDGE, y);
        y += 28;
      }
    }
  }
  pages.forEach((c, i) => {
    const p = c.getContext("2d")!;
    p.font = `400 19px ${family}`;
    p.fillStyle = "#666";
    p.fillText(`EduClass · ${new Date().toLocaleDateString("en-GB", { dateStyle: "long" })} · Page ${i + 1} of ${pages.length}`, EDGE, H - 62);
  });
  return pages;
}

/** The smallest valid PDF: one JPEG on each A4 page. */
export function pdfFrom(images: { data: Uint8Array; width: number; height: number }[]): Blob {
  const parts: BlobPart[] = [];
  const at: number[] = [];
  let size = 0;
  const put = (p: string | Uint8Array) => {
    const bytes = typeof p === "string" ? new TextEncoder().encode(p) : p;
    parts.push(bytes as BlobPart);
    size += bytes.length;
  };
  const obj = (n: number, head: string, stream?: Uint8Array) => {
    at[n] = size;
    put(`${n} 0 obj\n${head}\n`);
    if (stream) {
      put("stream\n");
      put(stream);
      put("\nendstream\n");
    }
    put("endobj\n");
  };
  put("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  images.forEach((img, i) => {
    const n = 3 + i * 3;
    const show = new TextEncoder().encode("q 595 0 0 842 0 0 cm /P Do Q");
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${n + 1} 0 R /Resources << /XObject << /P ${n + 2} 0 R >> >> >>`);
    obj(n + 1, `<< /Length ${show.length} >>`, show);
    obj(
      n + 2,
      `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.data.length} >>`,
      img.data,
    );
  });
  const count = 3 + images.length * 3;
  const table = size;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

export function saveAs(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[<>:"/\\|?*]+/g, " ").trim();
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export async function savePdf(report: Report, name: string) {
  await document.fonts.ready;
  const images = [];
  for (const c of draw(report)) {
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/jpeg", 0.88));
    if (!blob) throw new Error("canvas");
    images.push({ data: new Uint8Array(await blob.arrayBuffer()), width: c.width, height: c.height });
  }
  saveAs(pdfFrom(images), name);
}

/** Spreadsheets run a cell that starts like a sum, and names here are typed by students. */
export const csv = (rows: (string | number)[][]) =>
  "\ufeff" +
  rows
    .map((r) =>
      r
        .map((c) => {
          const t = typeof c === "string" && /^[=+\-@\t\r]/.test(c) ? `'${c}` : String(c);
          return /[",\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
        })
        .join(","),
    )
    .join("\r\n");
