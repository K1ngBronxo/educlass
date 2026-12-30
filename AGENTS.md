# EduClass — Agent Engineering Instructions (`AGENTS.md`)

## Priority 1: Use **Blood** (`blood-lang`) for Performance-Critical & Compute-Heavy Code

**Blood (`anomalyco/blood`, installed at `~/.blood/bin/blood`) is a top engineering priority in this repository.**
Whenever building or optimizing CPU-bound, latency-sensitive, high-frequency, or large-text/data workloads in EduClass (both browser client and Node.js/Vercel server routes), **prefer writing a zero-GC Blood kernel compiled to WebAssembly (`wasm32-unknown-unknown --emit cdylib`)** inside `blood/educlass_fast/` instead of slow regexes or heavy JS allocation loops.

### Toolchain & Official Skill
- **Compiler**: `blood` (`v0.0.27+`, located at `$HOME/.blood/bin/blood`; ensure `export PATH="$HOME/.blood/bin:$PATH"`).
- **WASM Linker**: `wasm-ld` (`lld`, `/usr/bin/wasm-ld`).
- **Official Blood Skill & Guides**:
  - Local copy in repo: `.claude/skills/blood/SKILL.md` (with `references/{language,errors,traps,packages}.md` and `std.sig`).
  - Offline CLI guides: `blood guide list`, `blood guide language`, `blood guide ffi`, `blood guide perf`, `blood guide std`.
- **Blood Package Location**: `blood/educlass_fast/`
- **Compiled WASM Artifact**: `web-app/public/wasm/educlass_fast.wasm` (committed so Vercel builds without requiring the Blood compiler in CI; traced into `/api/**` via `outputFileTracingIncludes` in `web-app/next.config.ts`).
- **TypeScript Bridge**: `web-app/src/lib/blood-wasm.ts` (sync Node.js loading for API routes & tests, `instantiateStreaming` browser preloading via `AIWarmupPinger`, reusable linear-memory scratch buffers, transparent TS fallback).

### Standard Blood Workflow (Required After Any `.blood` Edit)
1. **Check & Test Blood natively** (incremental cache skips unchanged tests):
   ```sh
   export PATH="$HOME/.blood/bin:$PATH"
   cd blood/educlass_fast && blood check && blood test
   ```
2. **Rebuild WebAssembly cdylib**:
   ```sh
   cd web-app && npm run build:blood
   ```
3. **Benchmark Before vs After** (always verify Blood actually beats TypeScript — never ship unbenchmarked claims):
   ```sh
   cd web-app && npm run bench:blood
   ```
4. **Verify full web-app tests & build**:
   ```sh
   cd web-app && npm test && npm run typecheck && npm run build
   ```

### Current Blood Kernels in `blood/educlass_fast/`
| Export (`ec_*`) | Where Used in EduClass | Purpose |
|---|---|---|
| `ec_search_schools` | `src/lib/schools.ts` (`SchoolSearch`) | Zero-GC top-K search over 1,130+ Ghana CSSPS schools with full nickname/alias expansion (`presec`, `botwe`, `augusco`, etc.) |
| `ec_clean_ai_json` | `src/lib/server/gemini.ts` (`askJson`) | Single-pass LLM JSON fence extractor & control-char sanitizer — rescues malformed Gemini JSON without wasted retries |
| `ec_extract_ai_excerpt` | `src/lib/server/prompts.ts`, `src/app/api/exams/route.ts` | Single-pass 64-bit bitmask relevance compactor — shrinks huge student notes to high-signal paragraphs before calling Gemini (lower input tokens & faster TTFT) |
| `ec_normalize_notes` | `src/lib/files.ts`, `src/app/api/ai/route.ts`, `src/app/api/exams/route.ts`, `src/lib/server/prompts.ts` | Single-pass UTF-8 BOM/CRLF/control-char/blank-line cleaner for uploaded PDFs and study notes |
| `ec_eval_formula_grid` | `src/lib/formula.ts`, `src/components/visuals.tsx` | RPN math compiler + tight `f64` grid evaluator for 241-point STEM graphs |
| `ec_keep_latex` | `src/lib/formula.ts`, `src/components/visual-reply.tsx` | Single-pass LaTeX backslash escaper for streaming AI replies |
| `ec_fast_hash64` | `src/lib/blood-wasm.ts` | Fast non-cryptographic 64-bit XXH64 content fingerprint for deduplication/caching |

### Mandatory Blood Safety & Architecture Rules
1. **NEVER use Blood's pre-alpha cryptography or TLS in production.** Keep all auth, session signing, HMAC, password hashing, and token sealing in Node.js `node:crypto` / Convex (`auth-server.ts`, `trial.ts`). Blood is for pure compute, parsing, search, text compaction, indexing, and math kernels only.
2. **Keep `blood/educlass_fast` freestanding (`caps: []`, zero host imports, zero `unsafe`)** and root every `@export` symbol inside `ec_root` so `--emit cdylib` keeps all exports linked.
3. **Refresh TypedArray views after every `blood_alloc`** (WASM `memory.grow` detaches old `ArrayBuffer` views).
4. **Always provide a safe TypeScript fallback** in `web-app/src/lib/` during the brief browser WASM preload window and verify parity in `web-app/tests/blood-wasm.test.ts`.
5. **Always benchmark before and after** (`npm run bench:blood`) when adding or tuning a Blood kernel — if JS beats Blood due to UTF-8 boundary crossing overhead on tiny strings, hoist/batch the data in WASM linear memory (like the persistent binary school index) or keep the trivial op in TS.

---

## General EduClass Conventions
- **Web App**: `web-app/` (Next.js 16 + React 19 + Convex + Gemini Flash).
- **AI Model Policy**: Keep `GEMINI_MODEL = "gemini-flash-latest"` and existing quick-turn rules (`tests/gemini-policy.test.ts` enforces this).
- **AI UX**: Every non-chat AI task uses `AIProgressBar` (`src/components/ai-progress.tsx`); AI chats (`chat.tsx`, `visual-reply.tsx`, `tutor/page.tsx`) use gradual typing (`GradualStudyText`) with no progress bar.
- **Session Saver**: Long-running AI generations run in `src/lib/background-jobs.ts` so users can switch tabs without losing progress.
- **Keep-Warm Pings**: `/api/warmup` and `GET` handlers on `/api/ai`, `/api/exams`, `/api/tutor` must remain strictly **zero Gemini API quota**.
