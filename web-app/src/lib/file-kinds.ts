/** Kinds of file people can upload. Anything that could run, or hide a script, is left out. */
interface FileKind {
  name: string;
  mime: string;
  /** How every real file of this kind begins, in hex. Text has no such mark. */
  starts?: string[];
  view: "pdf" | "image" | "text" | "words" | null;
}
const OOXML = "application/vnd.openxmlformats-officedocument.";
const ZIP = ["504b0304"];
const OLD_OFFICE = ["d0cf11e0a1b11ae1"];

export const FILE_KINDS: Record<string, FileKind> = {
  pdf: { name: "PDF", mime: "application/pdf", starts: ["25504446"], view: "pdf" },
  docx: { name: "Word", mime: `${OOXML}wordprocessingml.document`, starts: ZIP, view: "words" },
  pptx: { name: "PowerPoint", mime: `${OOXML}presentationml.presentation`, starts: ZIP, view: "words" },
  xlsx: { name: "Excel", mime: `${OOXML}spreadsheetml.sheet`, starts: ZIP, view: null },
  doc: { name: "Word", mime: "application/msword", starts: OLD_OFFICE, view: null },
  ppt: { name: "PowerPoint", mime: "application/vnd.ms-powerpoint", starts: OLD_OFFICE, view: null },
  jpg: { name: "Photo", mime: "image/jpeg", starts: ["ffd8ff"], view: "image" },
  png: { name: "Picture", mime: "image/png", starts: ["89504e470d0a1a0a"], view: "image" },
  webp: { name: "Picture", mime: "image/webp", starts: ["52494646"], view: "image" },
  txt: { name: "Text", mime: "text/plain", view: "text" },
  md: { name: "Text", mime: "text/plain", view: "text" },
  csv: { name: "Table", mime: "text/csv", view: "text" },
};
export const MAX_UPLOAD = 5 * 1024 * 1024;
export const TOO_BIG = "That file is over 5 MB. Try a smaller one.";
export const UPLOAD_ACCEPT = [...Object.keys(FILE_KINDS).map((k) => `.${k}`), ".jpeg"].join(",");

export function kindFromName(name: string): string {
  const end = /\.([a-z0-9]{2,5})$/i.exec(name.trim())?.[1].toLowerCase() ?? "";
  const kind = end === "jpeg" ? "jpg" : end;
  return Object.keys(FILE_KINDS).includes(kind) ? kind : "";
}

/** A name that is safe to show, and to save on any computer. */
export const fileName = (raw: unknown): string =>
  (typeof raw === "string" ? raw : "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>:"/\\|?*]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[. ]+/, "")
    .trim()
    .slice(0, 120);

/** Checks that the first bytes match what the name says it is. */
export function looksRight(kind: string, head: Uint8Array): boolean {
  const k = FILE_KINDS[kind];
  if (!k) return false;
  const hex = [...head].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!k.starts) return !head.includes(0);
  if (kind === "webp") return hex.startsWith("52494646") && hex.slice(16, 24) === "57454250";
  // Some scanners put a few stray bytes before the start of a PDF.
  if (kind === "pdf") return hex.includes("25504446");
  return k.starts.some((s) => hex.startsWith(s));
}

export const sizeText = (n: number) =>
  n >= 1024 * 1024 ? `${+(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
