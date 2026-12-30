/**
 * EduClass Blood WebAssembly acceleration runtime (`blood/educlass_fast` -> `/wasm/educlass_fast.wasm`).
 *
 * - Compiles from Blood (`wasm32-unknown-unknown --emit cdylib`), zero GC, zero host imports, zero `unsafe`.
 * - Loads synchronously in Node.js (Next.js API routes & tests) and asynchronously via `instantiateStreaming`
 *   in browsers (preloaded on app boot).
 * - Uses reusable scratch buffers + cached linear-memory school index to minimize JS<->WASM boundary overhead.
 */

interface BloodExports {
  memory: WebAssembly.Memory;
  blood_alloc: (len: number, align: number) => number;
  blood_free: (ptr: number, len: number) => void;
  __wasm_call_ctors?: () => void;
  ec_match: (ids: number, n: number, ranges: number, len: number, scores: number, count: number) => number;
  ec_root: (flag: number) => number;
  ec_keep_latex: (inPtr: number, inLen: number, outPtr: number, outLen: number) => number;
  ec_search_schools: (
    idxPtr: number,
    idxLen: number,
    qPtr: number,
    qLen: number,
    max: number,
    outPtr: number,
    outLen: number,
  ) => number;
  ec_eval_formula_grid: (
    exprPtr: number,
    exprLen: number,
    xMin: number,
    xMax: number,
    count: number,
    degrees: number,
    outPtr: number,
    outLen: number,
  ) => number;
  ec_normalize_notes: (inPtr: number, inLen: number, outPtr: number, outLen: number) => number;
  ec_fast_hash64: (inPtr: number, inLen: number) => bigint;
  ec_clean_ai_json: (inPtr: number, inLen: number, outPtr: number, outLen: number) => number;
  ec_extract_ai_excerpt: (
    notesPtr: number,
    notesLen: number,
    qPtr: number,
    qLen: number,
    maxBytes: number,
    outPtr: number,
    outLen: number,
  ) => number;
}

interface ScratchSlot {
  ptr: number;
  cap: number;
}

interface BloodEngine {
  ex: BloodExports;
  inSlot: ScratchSlot;
  auxSlot: ScratchSlot;
  outSlot: ScratchSlot;
  u32Slot: ScratchSlot;
  f64Slot: ScratchSlot;
  schoolCache: WeakMap<object, { ptr: number; len: number }>;
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const U32_OVERFLOW = 0xffff_ffff;

let engine: BloodEngine | null = null;
let loading: Promise<boolean> | null = null;
let nodeLoadAttempted = false;

function initInstance(inst: WebAssembly.Instance): BloodEngine {
  const ex = inst.exports as unknown as BloodExports;
  ex.__wasm_call_ctors?.();
  return {
    ex,
    inSlot: { ptr: 0, cap: 0 },
    auxSlot: { ptr: 0, cap: 0 },
    outSlot: { ptr: 0, cap: 0 },
    u32Slot: { ptr: 0, cap: 0 },
    f64Slot: { ptr: 0, cap: 0 },
    schoolCache: new WeakMap(),
  };
}

function ensureSlot(eng: BloodEngine, slot: ScratchSlot, bytesNeeded: number, align: number): number {
  const need = Math.max(64, bytesNeeded);
  if (slot.ptr && slot.cap >= need) return slot.ptr;
  if (slot.ptr) {
    eng.ex.blood_free(slot.ptr, slot.cap);
    slot.ptr = 0;
    slot.cap = 0;
  }
  // Grow geometrically to avoid frequent reallocations across streaming chunks
  const nextCap = Math.max(need, 4096, slot.cap ? slot.cap * 2 : 0);
  const ptr = eng.ex.blood_alloc(nextCap, align) >>> 0;
  if (!ptr) throw new Error("blood_alloc failed");
  slot.ptr = ptr;
  slot.cap = nextCap;
  return ptr;
}

function writeUtf8(eng: BloodEngine, slot: ScratchSlot, text: string): { ptr: number; len: number } {
  // Worst-case UTF-8 expansion is 3 bytes per UTF-16 code unit
  const maxBytes = text.length * 3 + 8;
  const ptr = ensureSlot(eng, slot, maxBytes, 16);
  const view = new Uint8Array(eng.ex.memory.buffer, ptr, slot.cap);
  const { written } = enc.encodeInto(text, view);
  return { ptr, len: written };
}

function trySyncNodeLoad(): BloodEngine | null {
  if (engine) return engine;
  if (nodeLoadAttempted || typeof window !== "undefined") return null;
  nodeLoadAttempted = true;
  try {
    // Dynamic indirect require keeps browser bundles completely clean of node:* imports.
    const req = (Function("return typeof process !== 'undefined' && process.getBuiltinModule ? process.getBuiltinModule : null")() as
      | ((id: string) => Record<string, unknown>)
      | null);
    if (!req) return null;
    const fs = req("node:fs") as { existsSync: (p: string) => boolean; readFileSync: (p: string) => Uint8Array };
    const path = req("node:path") as { resolve: (...parts: string[]) => string };
    const cwd = (globalThis as { process?: { cwd?: () => string } }).process?.cwd?.() ?? ".";
    const candidates = [
      path.resolve(cwd, "public/wasm/educlass_fast.wasm"),
      path.resolve(cwd, "web-app/public/wasm/educlass_fast.wasm"),
    ];
    for (const file of candidates) {
      if (fs.existsSync(file)) {
        const bytes = fs.readFileSync(file);
        const mod = new WebAssembly.Module(bytes as unknown as BufferSource);
        engine = initInstance(new WebAssembly.Instance(mod));
        return engine;
      }
    }
  } catch {
    // Fall back gracefully if filesystem or WebAssembly is unavailable.
  }
  return null;
}

function getEngine(): BloodEngine | null {
  if (engine) return engine;
  if (typeof window === "undefined") return trySyncNodeLoad();
  return null;
}

/** Preloads the Blood WASM engine in the browser (or initializes synchronously on Node.js). */
export function preloadBloodWasm(): Promise<boolean> {
  if (engine) return Promise.resolve(true);
  if (typeof window === "undefined") {
    return Promise.resolve(Boolean(trySyncNodeLoad()));
  }
  if (loading) return loading;
  loading = (async () => {
    try {
      const res = await fetch("/wasm/educlass_fast.wasm?v=2", { cache: "force-cache" });
      if (!res.ok) return false;
      let instantiated: WebAssembly.WebAssemblyInstantiatedSource;
      if (typeof WebAssembly.instantiateStreaming === "function") {
        try {
          instantiated = await WebAssembly.instantiateStreaming(res.clone());
        } catch {
          instantiated = await WebAssembly.instantiate(await res.arrayBuffer());
        }
      } else {
        instantiated = await WebAssembly.instantiate(await res.arrayBuffer());
      }
      engine = initInstance(instantiated.instance);
      return true;
    } catch {
      return false;
    }
  })();
  return loading;
}

export function isBloodWasmReady(): boolean {
  return Boolean(getEngine());
}

/** Blood WASM single-pass LaTeX escaper (returns null if engine is not loaded yet). */
export function bloodKeepLatex(program: string): string | null {
  const eng = getEngine();
  if (!eng) return null;
  if (!program.includes("\\")) return program;
  try {
    const { ptr: inPtr, len: inLen } = writeUtf8(eng, eng.inSlot, program);
    const outCap = inLen * 2 + 16;
    const outPtr = ensureSlot(eng, eng.outSlot, outCap, 16);
    const written = eng.ex.ec_keep_latex(inPtr, inLen, outPtr, outCap) >>> 0;
    if (written === U32_OVERFLOW) return null;
    // Copy slice out of WASM linear memory (TextDecoder rejects SharedArrayBuffer-like views in some runtimes)
    const slice = new Uint8Array(eng.ex.memory.buffer, outPtr, written);
    return dec.decode(slice);
  } catch {
    return null;
  }
}

/** Plain ASCII normalizer matching `src/lib/schools.ts` used once when building the binary school index. */
function plainAscii(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildSchoolIndex(
  eng: BloodEngine,
  rows: readonly [string, string, number][],
  regions: readonly string[],
): { ptr: number; len: number } {
  const cached = eng.schoolCache.get(rows);
  if (cached) return cached;

  // Pre-sort rows ONCE by exact tie-break order (name.length asc, name.localeCompare asc)
  // so Blood WASM only needs a single O(N) scan with stable top-K insertion!
  const entries = rows.map((r, origIdx) => ({
    origIdx,
    rawName: r[0],
    normName: enc.encode(` ${plainAscii(r[0])} `),
    normPlace: enc.encode(` ${plainAscii(`${r[1]} ${regions[r[2]] ?? ""}`)} `),
  }));
  entries.sort((a, b) => a.rawName.length - b.rawName.length || a.rawName.localeCompare(b.rawName));

  let totalBytes = 4;
  for (const e of entries) totalBytes += 8 + e.normName.length + e.normPlace.length;

  const ptr = eng.ex.blood_alloc(totalBytes, 16) >>> 0;
  if (!ptr) throw new Error("blood_alloc school index failed");
  const u8 = new Uint8Array(eng.ex.memory.buffer, ptr, totalBytes);
  const dv = new DataView(eng.ex.memory.buffer, ptr, totalBytes);
  dv.setUint32(0, entries.length, true);
  let pos = 4;
  for (const e of entries) {
    dv.setUint32(pos, e.origIdx, true);
    dv.setUint16(pos + 4, e.normName.length, true);
    dv.setUint16(pos + 6, e.normPlace.length, true);
    pos += 8;
    u8.set(e.normName, pos);
    pos += e.normName.length;
    u8.set(e.normPlace, pos);
    pos += e.normPlace.length;
  }
  const built = { ptr, len: totalBytes };
  eng.schoolCache.set(rows, built);
  return built;
}

/** Blood WASM Ghana school search returning matched row indices (null if WASM not loaded yet). */
export function bloodSearchSchoolIndices(
  rows: readonly [string, string, number][],
  regions: readonly string[],
  query: string,
  max = 30,
): number[] | null {
  const eng = getEngine();
  if (!eng || max <= 0) return null;
  try {
    const idx = buildSchoolIndex(eng, rows, regions);
    const { ptr: qPtr, len: qLen } = writeUtf8(eng, eng.auxSlot, query);
    const outPtr = ensureSlot(eng, eng.u32Slot, max * 4, 4);
    const found = eng.ex.ec_search_schools(idx.ptr, idx.len, qPtr, qLen, max, outPtr, max) >>> 0;
    if (found === 0) return [];
    const view = new Uint32Array(eng.ex.memory.buffer, outPtr, found);
    const out = new Array<number>(found);
    for (let i = 0; i < found; i++) out[i] = view[i];
    return out;
  } catch {
    return null;
  }
}

/** Blood WASM math formula compiler + tight f64 grid evaluator for interactive STEM graphs. */
export function bloodEvalFormulaGrid(
  expr: string,
  xMin: number,
  xMax: number,
  count: number,
  degrees = false,
): Float64Array | null {
  const eng = getEngine();
  if (!eng || count <= 0) return null;
  try {
    const { ptr: exprPtr, len: exprLen } = writeUtf8(eng, eng.inSlot, expr);
    const outPtr = ensureSlot(eng, eng.f64Slot, count * 8, 8);
    const n = eng.ex.ec_eval_formula_grid(exprPtr, exprLen, xMin, xMax, count, degrees ? 1 : 0, outPtr, count);
    if (n < 0) return null;
    // Copy out into a standalone Float64Array so scratch buffer can be reused safely
    return new Float64Array(eng.ex.memory.buffer.slice(outPtr, outPtr + n * 8));
  } catch {
    return null;
  }
}

/** Blood WASM single-pass UTF-8 study notes normalizer (BOM, CRLF, control chars, excess blank lines). */
export function bloodNormalizeNotes(text: string): string | null {
  const eng = getEngine();
  if (!eng) return null;
  try {
    const { ptr: inPtr, len: inLen } = writeUtf8(eng, eng.inSlot, text);
    const outCap = inLen + 16;
    const outPtr = ensureSlot(eng, eng.outSlot, outCap, 16);
    const written = eng.ex.ec_normalize_notes(inPtr, inLen, outPtr, outCap) >>> 0;
    if (written === U32_OVERFLOW) return null;
    return dec.decode(new Uint8Array(eng.ex.memory.buffer, outPtr, written));
  } catch {
    return null;
  }
}

/** Blood WASM fast 64-bit XXH64 content hash (hex string) for note/prompt fingerprinting. */
export function bloodFastHash64(text: string): string | null {
  const eng = getEngine();
  if (!eng) return null;
  try {
    const { ptr: inPtr, len: inLen } = writeUtf8(eng, eng.inSlot, text);
    const raw = BigInt.asUintN(64, eng.ex.ec_fast_hash64(inPtr, inLen));
    return raw.toString(16).padStart(16, "0");
  } catch {
    return null;
  }
}

/** Blood WASM one-pass AI JSON extractor + control-char sanitizer (rescues fenced/malformed Gemini JSON). */
export function bloodCleanAiJson(text: string): string | null {
  const eng = getEngine();
  if (!eng) return null;
  try {
    const { ptr: inPtr, len: inLen } = writeUtf8(eng, eng.inSlot, text);
    const outCap = inLen * 2 + 16;
    const outPtr = ensureSlot(eng, eng.outSlot, outCap, 16);
    const written = eng.ex.ec_clean_ai_json(inPtr, inLen, outPtr, outCap) >>> 0;
    if (written === 0 || written === U32_OVERFLOW) return null;
    return dec.decode(new Uint8Array(eng.ex.memory.buffer, outPtr, written));
  } catch {
    return null;
  }
}

/**
 * Blood WASM BM25-style relevance-ranked note compactor for AI prompts.
 * Picks the highest-signal paragraphs matching `query` within `maxBytes`, keeping original order.
 */
export function bloodExtractAiExcerpt(notes: string, query: string, maxBytes: number): string | null {
  const eng = getEngine();
  if (!eng || maxBytes <= 0) return null;
  try {
    const { ptr: nPtr, len: nLen } = writeUtf8(eng, eng.inSlot, notes);
    const { ptr: qPtr, len: qLen } = writeUtf8(eng, eng.auxSlot, query);
    const outCap = Math.min(nLen, maxBytes) + 16;
    const outPtr = ensureSlot(eng, eng.outSlot, outCap, 16);
    const written = eng.ex.ec_extract_ai_excerpt(nPtr, nLen, qPtr, qLen, maxBytes, outPtr, outCap) >>> 0;
    if (written === 0 || written === U32_OVERFLOW) return null;
    return dec.decode(new Uint8Array(eng.ex.memory.buffer, outPtr, written));
  } catch {
    return null;
  }
}

// Keep a single reusable index allocation. Never keep typed views across memory growth.
const postings: ScratchSlot = { ptr: 0, cap: 0 };
let uploaded: Uint16Array | undefined;
export function bloodMatch(ids: Uint16Array, ranges: Uint32Array, count: number) {
  const eng = getEngine();
  if (!eng?.ex.ec_match) return null;
  try {
    const ip = ensureSlot(eng, postings, ids.byteLength, 16);
    const rp = ensureSlot(eng, eng.auxSlot, ranges.byteLength, 4);
    const sp = ensureSlot(eng, eng.u32Slot, count * 4, 4);
    const memory = eng.ex.memory.buffer;
    if (uploaded !== ids) {
      new Uint16Array(memory, ip, ids.length).set(ids);
      uploaded = ids;
    }
    new Uint32Array(memory, rp, ranges.length).set(ranges);
    if (!eng.ex.ec_match(ip, ids.length, rp, ranges.length, sp, count)) return null;
    return new Uint32Array(memory, sp, count).slice();
  } catch {
    uploaded = undefined;
    return null;
  }
}
