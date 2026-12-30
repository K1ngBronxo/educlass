import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  bloodCleanAiJson,
  bloodEvalFormulaGrid,
  bloodExtractAiExcerpt,
  bloodFastHash64,
  bloodKeepLatex,
  bloodNormalizeNotes,
  bloodSearchSchoolIndices,
  isBloodWasmReady,
} from "../src/lib/blood-wasm.ts";
import { evalFormulaGrid, keepLatex, readFormula } from "../src/lib/formula.ts";
import { searchSchools, type SchoolRow } from "../src/lib/schools.ts";

test("Blood WASM engine loads synchronously in Node.js with all kernels ready", () => {
  assert.equal(isBloodWasmReady(), true, "expected public/wasm/educlass_fast.wasm to load");
});

test("bloodKeepLatex matches regex behavior across LaTeX commands, \\n newlines, and already-doubled slashes", () => {
  const cases = [
    String.raw`Solve $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$`,
    String.raw`Line 1\nLine 2 with \neq 0 and \nabla f(x) \, dx`,
    String.raw`Already \\frac{1}{2} stays untouched, \notin A, \leq 5, \parallel`,
    String.raw`Punctuation: \{a, b\} \; \: \! \% \$ \# \& \_ \| \( \) \[ \] \ `,
    "No backslashes at all!",
  ];
  const regexRef = (p: string) =>
    p.replace(
      /(?<!\\)\\(?:(?!n)(?=[a-zA-Z]{2})|(?=n(?:eq|e|u|ot|otin|i|abla|earrow|leq|geq|mid|parallel)(?![a-zA-Z]))|(?=[,;:!{}%$#&_|()[\] ]))/g,
      "\\\\",
    );
  for (const s of cases) {
    assert.equal(bloodKeepLatex(s), regexRef(s), `mismatch on: ${s}`);
    assert.equal(keepLatex(s), regexRef(s));
  }
});

test("bloodSearchSchoolIndices matches Ghana CSSPS nicknames & tie-breaks identically", () => {
  const data = JSON.parse(readFileSync(path.resolve(process.cwd(), "src/data/schools.json"), "utf8")) as {
    regions: string[];
    schools: SchoolRow[];
  };
  for (const q of ["Presec Legon", "Botwe", "Augusco", "Adisco", "Owass", "Geyhey", "Motown", "Kumasi Technical", "Accra SHS"]) {
    const idx = bloodSearchSchoolIndices(data.schools, data.regions, q, 10);
    assert.ok(idx && idx.length > 0, `expected Blood matches for "${q}"`);
    const viaSearch = searchSchools(data.schools, data.regions, q, 10);
    assert.equal(viaSearch.length, idx.length);
    assert.equal(viaSearch[0].name, data.schools[idx[0]][0]);
  }
  assert.deepEqual(bloodSearchSchoolIndices(data.schools, data.regions, "zzzznotreal", 10), []);
});

test("bloodEvalFormulaGrid matches readFormula across polynomials, implicit multiplication, and degree trig", () => {
  const exprs = ["y = x^2 - 4x + 3", "sin(2x) + cos(x)", "2(x + 1)(x - 3)", "sqrt(abs(x)) + 1"];
  for (const expr of exprs) {
    const f = readFormula(expr)!;
    const ys = evalFormulaGrid(expr, -4, 4, 33);
    assert.ok(ys && ys.length === 33);
    for (let k = 0; k < 33; k++) {
      const x = -4 + (8 * k) / 32;
      const expected = f(x);
      assert.ok(Math.abs(ys[k] - expected) < 1e-9, `${expr} at x=${x}: got ${ys[k]}, expected ${expected}`);
    }
  }
  // Degree mode special angles
  const deg = bloodEvalFormulaGrid("sin(x)", 0, 90, 2, true);
  assert.ok(deg);
  assert.equal(deg[0], 0);
  assert.equal(deg[1], 1);
  // Reject unsafe/invalid formulas
  assert.equal(bloodEvalFormulaGrid("alert(1)", 0, 1, 5, false), null);
});

test("bloodCleanAiJson rescues fenced and raw-newline Gemini JSON payloads", () => {
  const noisy = 'Here is your paper:\n```json\n{"title":"WASSCE\nMaths","ok":true}\n```\nEnjoy!';
  const cleaned = bloodCleanAiJson(noisy);
  assert.ok(cleaned);
  const parsed = JSON.parse(cleaned) as { title: string; ok: boolean };
  assert.equal(parsed.title, "WASSCE\nMaths");
  assert.equal(parsed.ok, true);
});

test("bloodNormalizeNotes, bloodExtractAiExcerpt, and bloodFastHash64 clean & compact notes accurately", () => {
  const raw = "\uFEFF  [Page 1]\r\nIntro to Biology  \r\n\r\n\r\n\r\nMitosis has prophase, metaphase, anaphase, and telophase.\r\n\r\nGeography covers rainfall and cocoa farming.  \n";
  const norm = bloodNormalizeNotes(raw);
  assert.ok(norm);
  assert.equal(norm.includes("\r"), false);
  assert.equal(norm.includes("\n\n\n"), false);
  assert.equal(norm.startsWith("[Page 1]"), true);

  const excerpt = bloodExtractAiExcerpt(
    `${norm}\n\n${"Unrelated filler paragraph about history and trade routes.\n\n".repeat(30)}`,
    "mitosis metaphase anaphase",
    220,
  );
  assert.ok(excerpt && excerpt.length <= 220);
  assert.ok(excerpt.toLowerCase().includes("mitosis"));

  const h1 = bloodFastHash64("EduClass Ghana");
  const h2 = bloodFastHash64("EduClass Ghana");
  const h3 = bloodFastHash64("EduClass WASSCE");
  assert.ok(h1 && h1.length === 16);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});
