/** Reads the words out of Word and PowerPoint files in the browser. Both are zip files with XML inside. */
const MAX_PART = 30 * 1024 * 1024;

async function unzip(data: ArrayBuffer, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(data);
  const out = new Map<string, string>();
  // The list of contents is at the end, after a marker that can have a short comment behind it.
  let end = data.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  let total = 0;
  for (let i = 0; i < count && view.getUint32(at, true) === 0x02014b50; i++) {
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(data, at + 46, nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!wanted(name)) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const body = new Uint8Array(data, start, packed);
    if (method !== 0 && method !== 8) throw new Error("unknown compression");
    const stream = new Blob([body]).stream();
    const reader = (method === 8 ? stream.pipeThrough(new DecompressionStream("deflate-raw")) : stream).getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      // A tiny file can unpack into gigabytes. Stop long before that hurts the phone.
      total += value.byteLength;
      if (total > MAX_PART) throw new Error("too big");
      text += decoder.decode(value, { stream: true });
    }
    out.set(name, text + decoder.decode());
  }
  return out;
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const letters = (xml: string) =>
  xml.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    const n = hex ? parseInt(hex, 16) : dec ? Number(dec) : 0;
    return n ? (n < 0x110000 ? String.fromCodePoint(n) : "") : (NAMED[name] ?? all);
  });

/** `ns` is "w" for Word and "a" for PowerPoint. The tags inside a paragraph are otherwise the same. */
export function paragraphs(xml: string, ns: "w" | "a"): string {
  const lines: string[] = [];
  for (const [, body] of xml.matchAll(new RegExp(`<${ns}:p(?: [^>]*[^/])?>(.*?)</${ns}:p>`, "gs"))) {
    let line = "";
    for (const m of body.matchAll(new RegExp(`<${ns}:t(?: [^>]*)?>([^<]*)</${ns}:t>|<${ns}:(tab|br|cr)\\b[^>]*/>|<m:t(?: [^>]*)?>([^<]*)</m:t>`, "g")))
      line += m[2] ? (m[2] === "tab" ? "\t" : "\n") : letters(m[1] ?? m[3] ?? "");
    if (line.trim()) lines.push(line.trim());
  }
  return lines.join("\n");
}

export async function officeText(data: ArrayBuffer, kind: "docx" | "pptx"): Promise<string> {
  if (kind === "docx") {
    const parts = await unzip(data, (n) => n === "word/document.xml");
    return paragraphs(parts.get("word/document.xml") ?? "", "w");
  }
  const parts = await unzip(data, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  return [...parts]
    .map(([name, xml]) => ({ n: Number(/(\d+)\.xml$/.exec(name)![1]), text: paragraphs(xml, "a") }))
    .sort((a, b) => a.n - b.n)
    .map((s) => `[Page ${s.n}]\n${s.text}`)
    .join("\n\n");
}
