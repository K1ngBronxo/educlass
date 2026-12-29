import { Parser } from "htmlparser2";
import { files } from "../data/curriculum.ts";
import { root } from "./curriculum.ts";
import { SUBJECTS, searchTerms } from "./subjects.ts";

const listed = new Set(files.map((f) => f[3]));
const subjects = SUBJECTS.filter((s) => !s.trade).map((s) => [s.id, searchTerms(s.name).join(" ")]);
const names = [
  ...subjects,
  ["design_comm", "design comm tech"],
  ["emaths", "add maths"],
  ["art_foundation", "art design foundation"],
  ["food", "food nutrition"],
  ["auto_metal", "automotive metal"],
  ["building_wood", "building woodwork"],
  ["electrical_electronic", "electrical electronics"],
  ["art_studio", "art and studio"],
  ["electrical_electronic", "electricals and electronics"],
  ["building_wood", "building and woodwork"],
  ...Object.entries({
    design_comm: "dct",
    living: "mil",
    manufacturing: "manufacturing",
    emaths: "additional maths",
    maths_support: "intervention maths",
    ict: "ict",
    int_science: "general science",
    peh_elective: "peh elective",
    peh: "peh core",
    core_maths: "maths",
    aerospace: "aviation",
    art_studio: "arts and design studio",
    asante_twi: "asanti twi",
    mfantse: "fante",
    crs: "crs",
    irs: "irs",
    rme: "rme",
    english: "english",
    fin_accounting: "accounting",
    literature: "literature",
    agric: "agric science",
    building_wood: "building construction and wood",
    auto_metal: "automobile and metal",
    electrical_electronic: "electrical and electronic",
  }),
].sort((a, b) => b[1].length - a[1].length);

// Consume only links published on a fixed Ministry landing page. Never follow page-provided hosts.
export function discover(html: string, year: number) {
  const additions = new Map<string, (typeof files)[number]>();
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (tag !== "a" || !attrs.href || additions.size >= 1500) return;
      let url;
      try {
        url = new URL(attrs.href, root);
      } catch {
        return;
      }
      if (!url.href.startsWith(root)) return;
      const path = url.href.slice(root.length).split(/[?#]/)[0];
      if (listed.has(path) || !/^20\d\d\/(?:0[1-9]|1[0-2])\/[a-z0-9_.()-]{1,200}\.pdf$/i.test(path)) return;
      const text = " " + searchTerms(path.slice(8, -4).replace(/amp/gi, "and")).join(" ") + " ";
      const subject = names.find(([, name]) => text.includes(" " + name + " "))?.[0];
      const statedYear = text.match(/\b(?:y|year|book)\s*([123])\b/)?.[1];
      if (!subject || (statedYear && Number(statedYear) !== year && !text.includes("manual"))) return;
      const kind = /\b(curriculum|syllabus)\b/.test(text)
        ? "syllabus"
        : /\b(teacher|teachers|t version|tm|tv|tversion|facilitator)\b/.test(text)
          ? "teacher"
          : /\b(lv|lversion|learner|learners|lm|student|sv)\b/.test(text)
            ? "learner"
            : null;
      if (!kind) return;
      additions.set(path, [subject, kind === "syllabus" ? 0 : year, kind, path]);
    },
  });
  parser.end(html);
  return [...additions.values()];
}
