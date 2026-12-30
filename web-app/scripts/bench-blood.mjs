#!/usr/bin/env node
/**
 * Real Before (TypeScript/JS) vs After (Blood wasm32-unknown-unknown) benchmark
 * across EduClass's actual hot workloads:
 *   1. Ghana CSSPS School Search (`schools.json` — all schools, realistic queries & nicknames)
 *   2. Streaming AI OpenUI/LaTeX Escaping (`keepLatex` on 18 KB streaming tutor reply)
 *   3. STEM Interactive Graph Evaluation (241-point trig/polynomial curve)
 *   4. Multi-page PDF/Study Note Normalization (60 KB notes with CRLF, control bytes, blank runs)
 *   5. AI Prompt Context Compaction (45 KB multi-chapter notes -> 6 KB top-relevance excerpt)
 *   6. AI Response JSON Extraction & Sanitization (fenced + raw newlines inside 15 KB exam payload)
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import {
  bloodCleanAiJson,
  bloodEvalFormulaGrid,
  bloodExtractAiExcerpt,
  bloodKeepLatex,
  bloodNormalizeNotes,
  bloodSearchSchoolIndices,
  isBloodWasmReady,
} from "../src/lib/blood-wasm.ts";
import { readFormula } from "../src/lib/formula.ts";

// Pure JS baselines (exact pre-Blood implementations)
const jsPlain = (s) =>
  s
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const SAME = {
  shs: ["senior high"],
  shts: ["senior high technical"],
  sec: ["senior high", "secondary"],
  secondary: ["senior high", "secondary"],
  tech: ["technical"],
  tvet: ["technical institute", "vocational", "technical training"],
  stem: ["science technology engineering"],
  presec: ["presby boys"],
  presbyterian: ["presby"],
  augusco: ["st augustines college"],
  botwe: ["mfantsipim"],
  kwabotwe: ["mfantsipim"],
  adisco: ["adisadel"],
  santaclausians: ["adisadel"],
  owass: ["opoku ware"],
  katakyie: ["opoku ware"],
  amanfoo: ["prempeh"],
  geyhey: ["wesley girls"],
  gey: ["wesley girls"],
  holico: ["holy child"],
  motown: ["achimota"],
  pojoss: ["pope john"],
  ghanacoll: ["ghana national"],
  tamasco: ["tamale senior"],
  saint: ["st"],
};

function jsSearchSchools(rows, regions, query, max = 30) {
  const words = jsPlain(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const found = [];
  for (let i = 0; i < rows.length; i++) {
    const [name, town, r] = rows[i];
    const n = ` ${jsPlain(name)} `;
    const place = ` ${jsPlain(`${town} ${regions[r]}`)} `;
    let score = 0;
    for (const w of words) {
      const forms = [w, ...(SAME[w] ?? [])];
      if (forms.some((f) => n.startsWith(` ${f}`))) score += 5;
      else if (forms.some((f) => n.includes(` ${f}`))) score += 3;
      else if (forms.some((f) => place.includes(` ${f}`))) score += 2;
      else if (w.length > 3 && n.includes(w)) score += 1;
      else {
        score = -1;
        break;
      }
    }
    if (score > 0) found.push({ idx: i, name, score });
  }
  return found
    .sort((a, b) => b.score - a.score || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .slice(0, max)
    .map((f) => f.idx);
}

const jsKeepLatex = (program) =>
  program.replace(
    /(?<!\\)\\(?:(?!n)(?=[a-zA-Z]{2})|(?=n(?:eq|e|u|ot|otin|i|abla|earrow|leq|geq|mid|parallel)(?![a-zA-Z]))|(?=[,;:!{}%$#&_|()[\] ]))/g,
    "\\\\",
  );

function jsEvalGrid(expr, xMin, xMax, count, degrees) {
  const f = readFormula(expr, { degrees });
  if (!f) return null;
  const out = new Float64Array(count);
  const span = xMax - xMin;
  const denom = Math.max(1, count - 1);
  for (let k = 0; k < count; k++) out[k] = f(xMin + (span * k) / denom);
  return out;
}

function jsNormalizeNotes(text) {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function jsCleanAiJson(text) {
  const s = text.search(/[{[]/);
  if (s < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  let out = "";
  for (let i = s; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) {
        out += ch;
        esc = false;
      } else if (ch === "\\") {
        out += ch;
        esc = true;
      } else if (ch === '"') {
        out += ch;
        inStr = false;
      } else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (ch.charCodeAt(0) >= 0x20) out += ch;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{" || ch === "[") depth++;
    else if (ch === "}" || ch === "]") depth--;
    out += ch;
    if (depth === 0) return out;
    if (depth < 0) return null;
  }
  return null;
}

function jsExtractAiExcerpt(notes, query, maxBytes) {
  if (notes.length <= maxBytes) return notes;
  const keys = (query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).slice(0, 16);
  const chunks = notes
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 256)
    .map((text, idx) => {
      const low = text.toLowerCase();
      let score = 1;
      let distinct = 0;
      for (const k of keys) {
        let hits = 0;
        let pos = 0;
        while (hits < 6) {
          const at = low.indexOf(k, pos);
          if (at < 0) break;
          hits++;
          pos = at + k.length;
        }
        if (hits > 0) {
          distinct++;
          score += 6 + (hits - 1) * 2;
        }
      }
      if (distinct >= 2) score += distinct * 5;
      if (idx < 2) score += 2;
      return { idx, text, score, picked: false };
    });
  const sorted = [...chunks].sort((a, b) => b.score - a.score || a.idx - b.idx);
  let used = 0;
  for (const c of sorted) {
    const need = c.text.length + (used > 0 ? 2 : 0);
    if (used + need <= maxBytes) {
      c.picked = true;
      used += need;
    }
  }
  return chunks
    .filter((c) => c.picked)
    .map((c) => c.text)
    .join("\n\n");
}

function bench(name, iters, fnBefore, fnAfter) {
  // Warmup
  for (let i = 0; i < Math.min(20, iters); i++) {
    fnBefore();
    fnAfter();
  }
  // ABBA interleaving to avoid JIT/thermal bias
  const half = Math.max(1, Math.floor(iters / 2));
  const t0 = performance.now();
  for (let i = 0; i < half; i++) fnBefore();
  const b1 = performance.now() - t0;

  const t1 = performance.now();
  for (let i = 0; i < iters; i++) fnAfter();
  const aTotal = performance.now() - t1;

  const t2 = performance.now();
  for (let i = 0; i < iters - half; i++) fnBefore();
  const b2 = performance.now() - t2;

  const beforeMs = b1 + b2;
  const afterMs = aTotal;
  const speedup = beforeMs / afterMs;
  return {
    name,
    iters,
    beforePerOpUs: (beforeMs * 1000) / iters,
    afterPerOpUs: (afterMs * 1000) / iters,
    speedup,
  };
}

if (!isBloodWasmReady()) {
  console.error("ERROR: Blood WASM module did not load.");
  process.exit(1);
}

const schoolsData = JSON.parse(readFileSync(path.resolve(process.cwd(), "src/data/schools.json"), "utf8"));
const queries = ["Presec Legon", "Accra SHS", "Botwe", "Kumasi Technical", "St Augustine", "Tamale", "Wesley Girls", "TVET Accra"];

// Parity check on school search
for (const q of queries) {
  const b = jsSearchSchools(schoolsData.schools, schoolsData.regions, q, 30);
  const a = bloodSearchSchoolIndices(schoolsData.schools, schoolsData.regions, q, 30);
  if (JSON.stringify(b) !== JSON.stringify(a)) {
    console.error("School search mismatch for:", q, { b: b.slice(0, 5), a: a?.slice(0, 5) });
    process.exit(1);
  }
}

const latexSample =
  'root = Card(title="Quadratic Formula & Trig", body="Solve $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ where $a \\neq 0$ and $\\sin(\\theta) \\leq 1$.\\nStep 1: Expand\\\\keep and check $\\nabla f(x) \\, dx$.")\n'.repeat(
    100,
  );
if (jsKeepLatex(latexSample) !== bloodKeepLatex(latexSample)) {
  console.error("keepLatex mismatch!");
  process.exit(1);
}

const notesSample =
  "\uFEFF[Page 1]\r\n  Photosynthesis Overview   \r\n\r\n\r\nChlorophyll absorbs sunlight in the thylakoid membranes.   \r\n\r\n" +
  Array.from(
    { length: 120 },
    (_, i) =>
      `[Page ${i + 2}]\r\nSection ${i}: ${
        i % 19 === 0
          ? "Mitosis divides a diploid somatic cell through prophase, metaphase, anaphase, and telophase to produce two genetically identical daughter cells."
          : "Economic geography of West Africa covers cocoa farming, rainfall belts, soil fertility, trade routes, and transport networks across regions."
      }   \r\n\r\n\r\n`,
  ).join("");

const noisyAiJson =
  "Sure! Here is your WASSCE paper:\n```json\n" +
  JSON.stringify({
    questions: Array.from({ length: 20 }, (_, i) => ({
      prompt: `Question ${i + 1}: Solve 2x^2 - 5x + 3 = 0 and explain\nthe discriminant.`,
      options: ["x = 1 or 1.5", "x = -1 or 2", "x = 3 or 0.5", "x = 2 or 3"],
      answer: 0,
      explanation: "Factor as (2x - 3)(x - 1) = 0.\nThus x = 1.5 or x = 1.",
    })),
  }).replace(/\\n/g, "\n") +
  "\n```\nGood luck!";

const results = [
  bench(
    `School Search (${schoolsData.schools.length} Ghana schools)`,
    400,
    () => {
      for (const q of queries) jsSearchSchools(schoolsData.schools, schoolsData.regions, q, 30);
    },
    () => {
      for (const q of queries) bloodSearchSchoolIndices(schoolsData.schools, schoolsData.regions, q, 30);
    },
  ),
  bench(
    `AI Streaming keepLatex (${(latexSample.length / 1024).toFixed(1)} KB)`,
    1000,
    () => jsKeepLatex(latexSample),
    () => bloodKeepLatex(latexSample),
  ),
  bench(
    "STEM Graph 241-pt Eval (sin(2x)+x^2-3x)",
    2000,
    () => jsEvalGrid("y = sin(2x) + x^2 - 3x + 1", -10, 10, 241, false),
    () => bloodEvalFormulaGrid("y = sin(2x) + x^2 - 3x + 1", -10, 10, 241, false),
  ),
  bench(
    `Uploaded Note Normalizer (${(notesSample.length / 1024).toFixed(1)} KB)`,
    600,
    () => jsNormalizeNotes(notesSample),
    () => bloodNormalizeNotes(notesSample),
  ),
  bench(
    `AI Prompt Note Compactor (${(notesSample.length / 1024).toFixed(1)} KB -> 4 KB)`,
    500,
    () => jsExtractAiExcerpt(notesSample, "mitosis metaphase anaphase telophase", 4096),
    () => bloodExtractAiExcerpt(notesSample, "mitosis metaphase anaphase telophase", 4096),
  ),
  bench(
    `AI JSON Sanitizer (${(noisyAiJson.length / 1024).toFixed(1)} KB)`,
    1500,
    () => jsCleanAiJson(noisyAiJson),
    () => bloodCleanAiJson(noisyAiJson),
  ),
];

console.log("\n=== EduClass Benchmark: TypeScript (Before) vs Blood WASM (After) ===\n");
console.log(
  "| Workload | Before (TS) | After (Blood WASM) | Speedup |",
);
console.log("|---|---:|---:|---:|");
for (const r of results) {
  const fmt = (us) => (us >= 1000 ? `${(us / 1000).toFixed(2)} ms` : `${us.toFixed(1)} µs`);
  console.log(`| ${r.name} | ${fmt(r.beforePerOpUs)} | ${fmt(r.afterPerOpUs)} | **${r.speedup.toFixed(2)}x** |`);
}

// Show AI token savings from Blood note compaction
const rawTokens = Math.round(notesSample.length / 4);
const compacted = bloodExtractAiExcerpt(notesSample, "mitosis metaphase anaphase telophase", 4096) ?? "";
const compactTokens = Math.round(compacted.length / 4);
console.log(
  `\nAI Prompt Token Compaction: ~${rawTokens} est. input tokens -> ~${compactTokens} est. input tokens (${Math.round(
    (1 - compactTokens / rawTokens) * 100,
  )}% smaller prompt sent to Gemini in ${(results[4].afterPerOpUs / 1000).toFixed(3)} ms).`,
);

const { resources, findResources } = await import("../src/lib/curriculum.ts");
const { buildIndex } = await import("../src/lib/resource-index.ts");
const index = buildIndex(resources.map(r => r.terms));
const learner = {subjects:[], programme:"", form:"SHS 1",role:"student"};
for (const searchIndex of [undefined,index]) {
  const start = performance.now();
  for(let i=0;i<500;i++) findResources(learner,["algebra","science section 3","biology","energy"][i%4],0,"",false,resources,searchIndex);
  console.log(searchIndex ? "Indexed Blood" : "Original scan", "curriculum ms/search", ((performance.now()-start)/500).toFixed(3));
}
