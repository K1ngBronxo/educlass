/** Reads a formula in x, such as "x^2 - 4x + 3", without ever running it as code. Null if it cannot be read. */
export function readFormula(source: string, opts: { degrees?: boolean } = {}): ((x: number) => number) | null {
  type Fn = (x: number) => number;
  const deg = Boolean(opts.degrees);
  const rad = (v: number) => (v * Math.PI) / 180;
  const names: Record<string, (v: number) => number> = {
    sin: deg
      ? (v) => {
          if (!Number.isFinite(v)) return NaN;
          const m = ((v % 360) + 360) % 360;
          if (m === 0 || m === 180) return 0;
          if (m === 90) return 1;
          if (m === 270) return -1;
          return Number(Math.sin(rad(v)).toPrecision(12));
        }
      : Math.sin,
    cos: deg
      ? (v) => {
          if (!Number.isFinite(v)) return NaN;
          const m = ((v % 360) + 360) % 360;
          if (m === 90 || m === 270) return 0;
          if (m === 0) return 1;
          if (m === 180) return -1;
          return Number(Math.cos(rad(v)).toPrecision(12));
        }
      : Math.cos,
    tan: deg
      ? (v) => {
          if (!Number.isFinite(v)) return NaN;
          const m = ((v % 180) + 180) % 180;
          if (m === 90) return NaN;
          if (m === 0) return 0;
          if (m === 45) return 1;
          if (m === 135) return -1;
          return Number(Math.tan(rad(v)).toPrecision(12));
        }
      : Math.tan,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10,
  };
  const text = source.replace(/^\s*(y|f\(x\))\s*=/, "").replace(/−/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\*\*/g, "^");
  if (text.length > 200) return null;
  const tokens = text.match(/\d+\.?\d*|\.\d+|sqrt|sin|cos|tan|abs|exp|log|ln|pi|π|[xe]|[-+*/^()]|\S/g) ?? [];
  let at = 0;

  function sum(): Fn {
    let left = product();
    while (tokens[at] === "+" || tokens[at] === "-") {
      const minus = tokens[at++] === "-";
      const a = left;
      const b = product();
      left = minus ? (x) => a(x) - b(x) : (x) => a(x) + b(x);
    }
    return left;
  }
  function product(): Fn {
    let left = signed();
    for (;;) {
      const t = tokens[at];
      if (t === undefined || t === "+" || t === "-" || t === ")") return left;
      const a = left;
      if (t === "*" || t === "/") at++;
      // Two things side by side are multiplied: 4x, 2sin(x), (x+1)(x-2).
      const b = t === "*" || t === "/" ? signed() : power();
      left = t === "/" ? (x) => a(x) / b(x) : (x) => a(x) * b(x);
    }
  }
  function signed(): Fn {
    if (tokens[at] === "-") {
      at++;
      const v = signed();
      return (x) => -v(x);
    }
    if (tokens[at] === "+") at++;
    return power();
  }
  function power(): Fn {
    const base = atom();
    if (tokens[at] !== "^") return base;
    at++;
    const to = signed();
    return (x) => base(x) ** to(x);
  }
  function atom(): Fn {
    const t = tokens[at++];
    if (t === undefined) throw new Error("unfinished");
    if (/^[\d.]/.test(t)) return () => Number(t);
    if (t === "x") return (x) => x;
    if (t === "e") return () => Math.E;
    if (t === "pi" || t === "π") return () => Math.PI;
    if (t === "(") {
      const inside = sum();
      if (tokens[at++] !== ")") throw new Error("bracket");
      return inside;
    }
    const fn = Object.hasOwn(names, t) ? names[t] : null;
    if (!fn) throw new Error(`unknown ${t}`);
    const of = atom();
    return (x) => fn(of(x));
  }

  try {
    const f = sum();
    return at === tokens.length ? f : null;
  } catch {
    return null;
  }
}

/** Round numbers that cover a range, for the marks on an axis. */
export function ticks(min: number, max: number, about = 6): number[] {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return [];
  const rough = span / about;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * size).find((s) => s >= rough)!;
  const out: number[] = [];
  for (let i = Math.ceil(min / step - 1e-9); i * step <= max + step * 1e-9; i++) out.push(Number((i * step).toPrecision(12)));
  return out;
}

import { bloodEvalFormulaGrid, bloodKeepLatex } from "./blood-wasm.ts";

/** Evaluates `count` evenly spaced points across `[xMin, xMax]` using Blood WASM when loaded. */
export function evalFormulaGrid(
  source: string,
  xMin: number,
  xMax: number,
  count: number,
  opts: { degrees?: boolean } = {},
): Float64Array | null {
  const fast = bloodEvalFormulaGrid(source, xMin, xMax, count, Boolean(opts.degrees));
  if (fast !== null) return fast;
  const f = readFormula(source, opts);
  if (!f || count <= 0) return null;
  const out = new Float64Array(count);
  const span = xMax - xMin;
  const denom = Math.max(1, count - 1);
  for (let k = 0; k < count; k++) out[k] = f(xMin + (span * k) / denom);
  return out;
}

/**
 * The model writes LaTeX with single backslashes inside quoted strings, where \t and \f already mean tab and form feed.
 * Doubling them first keeps \text and \frac whole. A real line break, \n, is left alone unless it starts a LaTeX word.
 */
export const keepLatex = (program: string): string => {
  const fast = bloodKeepLatex(program);
  if (fast !== null) return fast;
  return program.replace(
    /(?<!\\)\\(?:(?!n)(?=[a-zA-Z]{2})|(?=n(?:eq|e|u|ot|otin|i|abla|earrow|leq|geq|mid|parallel)(?![a-zA-Z]))|(?=[,;:!{}%$#&_|()[\] ]))/g,
    "\\\\",
  );
};
