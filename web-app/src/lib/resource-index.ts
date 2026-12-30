import { bloodMatch } from "./blood-wasm.ts";

export function buildIndex(rows: readonly string[][]) {
  if (rows.length > 65535) throw new RangeError("Catalogue too large");
  const lists = new Map<string, number[]>();
  rows.forEach((terms, id) => {
    for (const term of new Set(terms)) {
      const list = lists.get(term);
      if (list) list.push(id);
      else lists.set(term, [id]);
    }
  });
  const keys = [...lists.keys()].sort();
  const offsets = new Uint32Array(keys.length + 1);
  const ids: number[] = [];
  keys.forEach((key, i) => {
    ids.push(...lists.get(key)!);
    offsets[i + 1] = ids.length;
  });
  return { keys, offsets, ids: Uint16Array.from(ids), count: rows.length };
}
export type Index = ReturnType<typeof buildIndex>;

export function matchIndex({ keys, offsets, ids, count }: Index, words: string[], native = true) {
  function lower(term: string) {
    let start = 0,
      end = keys.length;
    while (start < end) {
      const mid = (start + end) >>> 1;
      if (keys[mid] < term) start = mid + 1;
      else end = mid;
    }
    return start;
  }
  const ranges = new Uint32Array(words.length * 4);
  words.forEach((word, i) => {
    const a = lower(word);
    const b = /^\d+$/.test(word) ? a + Number(keys[a] === word) : lower(word + "\uffff");
    ranges.set([offsets[a], offsets[b]], i * 4);
    if (word.length > 4 && word.endsWith("s")) {
      const stem = word.slice(0, -1),
        j = lower(stem);
      if (keys[j] === stem) ranges.set([offsets[j], offsets[j + 1]], i * 4 + 2);
    }
  });
  const result = native && bloodMatch(ids, ranges, count);
  if (result) return result;
  const scores = new Uint32Array(count);
  for (let i = 0; i < ranges.length; i += 2) {
    for (let j = ranges[i]; j < ranges[i + 1]; j++) {
      if (scores[ids[j]] === i >>> 2) scores[ids[j]]++;
    }
  }
  return scores;
}
