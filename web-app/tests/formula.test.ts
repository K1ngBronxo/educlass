import assert from "node:assert/strict";
import { test } from "node:test";
import { tokenize } from "@openuidev/lang-core";
import { keepLatex, readFormula, ticks } from "../src/lib/formula.ts";

const at = (f: string, x: number) => Number(readFormula(f)!(x).toFixed(6));

test("reads the formulas a student meets", () => {
  assert.equal(at("x^2 - 4x + 3", 1), 0);
  assert.equal(at("y = 2x + 1", 3), 7);
  assert.equal(at("-x^2", 3), -9);
  assert.equal(at("2^-x", 2), 0.25);
  assert.equal(at("(x+1)(x-2)", 4), 10);
  assert.equal(at("1/2x", 4), 2);
  assert.equal(at("2sin(x)", Math.PI / 2), 2);
  assert.equal(at("sqrt(x) * 3 − 1", 9), 8);
});

test("refuses anything that is not a formula", () => {
  for (const bad of ["", "x +", "(x", "alert(1)", "constructor(x)", "x; y", "x = 2"]) assert.equal(readFormula(bad), null, bad);
});

test("axis marks are round numbers inside the range", () => {
  assert.deepEqual(ticks(-1, 5), [-1, 0, 1, 2, 3, 4, 5]);
  assert.deepEqual(ticks(0, 0.5), [0, 0.1, 0.2, 0.3, 0.4, 0.5]);
  assert.deepEqual(ticks(3, 3), []);
});

test("LaTeX survives the reply parser", () => {
  const read = (written: string) => (tokenize(keepLatex(`"${written}"`))[0] as { v: string }).v;
  for (const maths of [
    String.raw`x = 1 \text{ or } x = 3`,
    String.raw`\frac{1}{2} \times \theta \neq \rho \beta`,
    String.raw`2 \, \text{mol} \sin x \nu`,
    String.raw`\{1, 2\} 50\%`,
  ]) assert.equal(read(maths), maths);
  assert.equal(read(String.raw`\\frac{1}{2}`), String.raw`\frac{1}{2}`);
  assert.equal(read(String.raw`- one\n- two\nThen`), "- one\n- two\nThen");
  assert.equal(read(String.raw`say \"yes\"`), 'say "yes"');
});
