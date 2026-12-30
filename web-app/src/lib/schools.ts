/** One row of `src/data/schools.json`: name, town, index into `regions`. */
export type SchoolRow = [string, string, number];

export interface School {
  name: string;
  town: string;
  region: string;
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** What students type, and what the official register calls it. */
const SAME: Record<string, string[]> = {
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

import { bloodSearchSchoolIndices } from "./blood-wasm.ts";

/** Best matches first. Every word typed has to match the name, town or region. */
export function searchSchools(rows: SchoolRow[], regions: string[], query: string, max = 30): School[] {
  const fastIdx = bloodSearchSchoolIndices(rows, regions, query, max);
  if (fastIdx !== null) {
    return fastIdx.map((i) => {
      const [name, town, r] = rows[i];
      return { name, town, region: regions[r] };
    });
  }
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const found: { school: School; score: number }[] = [];
  for (const [name, town, r] of rows) {
    const n = ` ${plain(name)} `;
    const place = ` ${plain(`${town} ${regions[r]}`)} `;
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
    if (score > 0) found.push({ school: { name, town, region: regions[r] }, score });
  }
  return found
    .sort((a, b) => b.score - a.score || a.school.name.length - b.school.name.length || a.school.name.localeCompare(b.school.name))
    .slice(0, max)
    .map((f) => f.school);
}

/** Splits a name so the letters the student typed can be shown stronger. */
export function markMatch(name: string, query: string): { text: string; hit: boolean }[] {
  const words = query.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return [{ text: name, hit: false }];
  return name
    .split(new RegExp(`(${words.join("|")})`, "gi"))
    .filter(Boolean)
    .map((text) => ({ text, hit: words.some((w) => new RegExp(`^${w}$`, "i").test(text)) }));
}
