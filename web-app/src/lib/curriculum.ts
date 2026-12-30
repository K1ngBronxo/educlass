import { matchIndex, type Index } from "./resource-index.ts";
import { topics } from "../data/curriculum-topics.ts";
import { files } from "../data/curriculum.ts";
import { curriculumIds, mySubjects, searchTerms, subjectById, subjectTerms } from "./subjects.ts";

export const portal = "https://curriculumresources.edu.gh/";
export const root = portal + "wp-content/uploads/";
export const sources = { learner: "Learner", teacher: "Teacher", syllabus: "Syllabus" };
type Profile = { subjects: string[]; programme: string; form: string; role: string };
export const schoolYear = (form: string) => Number(/^(?:SHS|Year) ([123])$/.exec(form)?.[1] ?? 0);

function part(path: string, kind: keyof typeof sources) {
  if (kind === "syllabus") return "Curriculum";
  const section = /section(?:-LV)?[-_ ]*(\d+)/i.exec(path)?.[1];
  const level = /level-(\d+)/i.exec(path)?.[1];
  const module = /module-(\d+)/i.exec(path)?.[1] ?? (/module-section/i.test(path) ? "1" : "");
  const prefix = level ? "Level " + level + " · " : module ? "Module " + module + " · " : "";
  if (section) return prefix + "Section " + section;
  if (kind === "teacher" && /manual|\bTM[_-]|_TM/i.test(path)) {
    const book = /(?:book|bk)-(\d+)/i.exec(path)?.[1];
    return book ? "Manual " + book : "Teacher manual";
  }
  return kind === "teacher" ? "Teacher edition" : "Learner book";
}

// Multiple editions of a single section stay together, newest upload first.
export function catalogue(rows = files) {
  const grouped = new Map<
    string,
    { id: string; subject: string; year: number; kind: keyof typeof sources; label: string; paths: string[]; terms: string[] }
  >();
  for (const [subject, year, kind, path] of rows) {
    const label = part(path, kind);
    const id = [subject, year, kind, label].join(":");
    const existing = grouped.get(id);
    if (existing) {
      existing.paths.push(path);
      continue;
    }
    const words = searchTerms([label, sources[kind], year ? "shs year " + year : "syllabus curriculum", "pdf"].join(" "));
    grouped.set(id, { id, subject, year, kind, label, paths: [path], terms: [...subjectTerms(subject), ...words] });
  }
  // Keep a searchable outline when the source only has a year landing page.
  for (const id of Object.keys(topics)) {
    if (grouped.has(id) || !id.endsWith(":Learner book")) continue;
    const [subject, y] = id.split(":");
    const year = Number(y);
    grouped.set(id, {
      id,
      subject,
      year,
      label: "Topic guide",
      kind: "learner",
      paths: [],
      terms: [...subjectTerms(subject), ...searchTerms("shs year " + y + " learner topic guide")],
    });
  }
  return [...grouped.values()].map((r) => ({
    ...r,
    topics: topics[r.id] ?? [],
    terms: [...r.terms, ...searchTerms(topics[r.id]?.join(" ") ?? "")],
    paths: r.paths.sort((a, b) => b.slice(0, 7).localeCompare(a.slice(0, 7))),
  }));
}
export const resources = catalogue();
export type Resource = (typeof resources)[number];
export const titleOf = (r: Resource) =>
  [subjectById(r.subject).name, r.year ? "Year " + r.year : "", r.label].filter(Boolean).join(" · ");

export const queryYear = (q: string) => Number(q.match(/\b(?:year|shs)\s*([123])\b/i)?.[1] ?? 0);
export function findResources(
  profile: Profile,
  query: string,
  year: number,
  kind: string,
  mineOnly: boolean,
  collection = resources,
  index?: Index,
) {
  const explicitYear = queryYear(query);
  year = explicitYear || year;
  const section = query.match(/\bsection\s*(\d+)/i)?.[1];
  const unit = query.match(/\b(module|level)\s*(\d+)/i);
  const words = searchTerms(query.replace(/(shs|year|section)(\d)/gi, "$1 $2"));
  const scores = index && words.length ? matchIndex(index, words) : null;
  const ids = curriculumIds(mySubjects(profile));
  const yearOf = schoolYear(profile.form);
  const preferred = profile.role === "teacher" ? "teacher" : "learner";
  const priority = (r: Resource) =>
    (ids.includes(r.subject) ? 0 : 100) +
    (profile.subjects.includes(r.subject) ? 0 : 10) +
    (yearOf && r.year !== yearOf ? 4 : 0) +
    (r.kind === preferred ? 0 : r.kind === "syllabus" ? 2 : 1);
  return collection
    .filter(
      (r, i) =>
        (!mineOnly || ids.includes(r.subject)) &&
        (!year || r.year === year || !r.year) &&
        (!kind || r.kind === kind) &&
        (scores ? scores[i] === words.length : words.every((w) =>
          r.terms.some((t) => (/^\d+$/.test(w) ? w === t : t.startsWith(w) || (w.length > 4 && w === t + "s"))),
        )) &&
        (!section || r.label.endsWith("Section " + section)) &&
        (!unit || r.label.toLowerCase().startsWith(unit[1].toLowerCase() + " " + unit[2] + " ")) &&
        (!explicitYear || r.year === explicitYear),
    )
    .sort(
      (a, b) =>
        priority(a) - priority(b) ||
        subjectById(a.subject).name.localeCompare(subjectById(b.subject).name) ||
        a.year - b.year ||
        a.label.localeCompare(b.label, "en", { numeric: true }),
    );
}
