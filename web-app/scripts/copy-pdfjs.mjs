// Serves pdf.js's decoders and fonts from our own origin, so scanned PDFs open without a CDN.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const from = "node_modules/pdfjs-dist";
const to = "public/pdfjs";
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const dir of ["wasm", "standard_fonts", "cmaps", "iccs"]) cpSync(`${from}/${dir}`, `${to}/${dir}`, { recursive: true });
cpSync(`${from}/build/pdf.worker.min.mjs`, `${to}/pdf.worker.min.mjs`);
