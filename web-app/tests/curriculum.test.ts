import assert from "node:assert/strict";
import { test } from "node:test";
import { files } from "../src/data/curriculum.ts";
import { findResources, resources, root, schoolYear } from "../src/lib/curriculum.ts";
import { subjectById, offeredSubjects } from "../src/lib/subjects.ts";
import { discover } from "../src/lib/portal-index.ts";

const profile = { subjects: ["biology"], programme: "General Science", role: "student", form: "SHS 2" };
test("curriculum files have unique Ministry paths and known subjects", () => {
  const seen = new Set();
  for (const [id, year, kind, path] of files) {
    assert.notEqual(subjectById(id).id, "other", id);
    assert.match(path, /^20\d\d\/\d\d\/[A-Za-z0-9_.-]+\.pdf$/);
    assert.ok(!seen.has(path), path);
    seen.add(path);
    assert.equal(kind === "syllabus", year === 0);
  }
  assert.equal(resources.flatMap((r) => r.paths).length, seen.size);
});
test("search preserves old terms, section numbers and programme priority", () => {
  assert.equal(schoolYear(profile.form), 2);
  assert.equal(findResources(profile, "shs1 biology section 4", 2, "learner", false)[0].year, 1);
  assert.equal(findResources(profile, "", 2, "learner", true)[0].subject, "biology");
  assert.ok(findResources(profile, "elective maths", 1, "learner", false).some((r) => r.subject === "emaths"));
  assert.equal(findResources(profile, "core maths section 3", 1, "learner", true).length, 0);
  assert.equal(findResources(profile, "government section 1", 1, "learner", false).length, 1);
  assert.equal(findResources(profile, "intervention maths module 3 section 4", 1, "learner", false).length, 1);
  assert.equal(findResources(profile, "integrated science", 2, "learner", true)[0].subject, "int_science");
  assert.equal(findResources(profile, "Spanish", 1, "learner", true).length, 0);
  assert.equal(findResources(profile, "Spanish", 1, "learner", false).length, 23);
  assert.equal(
    findResources(profile, "", 1, "teacher", false).every((r) => r.kind === "teacher"),
    true,
  );
});
test("legacy selections remain readable without resurfacing old SHS defaults", () => {
  const current = offeredSubjects(profile);
  assert.ok(!current.some((s) => s.id === "cost_accounting" || s.id === "gka"));
  assert.equal(subjectById("gka").name, "General Knowledge in Art");
  assert.ok(offeredSubjects({ ...profile, subjects: ["gka"] }).some((s) => s.id === "gka"));
  assert.ok(current.some((s) => s.id === "art_foundation"));
});
test("only identifiable PDF links on the official upload host can extend the index", () => {
  const example = "2026/12/Additional-Maths_LM_Y2-ONLINE.pdf";
  const html = [
    root + example,
    root + example,
    "https://example.org/" + example,
    root + "../" + example,
    root + "2026/12/other.pdf",
    root + "2026/12/English-Teacher-Manual.pdf",
    root + files[0][3],
  ]
    .map((href) => '<a href="' + href + '">book</a>')
    .join("");
  assert.deepEqual(discover(html, 2), [
    ["emaths", 2, "learner", example],
    ["english", 2, "teacher", "2026/12/English-Teacher-Manual.pdf"],
  ]);
});
test("topic searches target the relevant section and preserve teacher editions", () => {
  const result = findResources(profile, "cell biology", 1, "learner", false);
  assert.ok(result.some((r) => r.subject === "biology" && r.label === "Section 3"));
  assert.ok(!result.some((r) => r.subject === "biology" && r.label === "Section 6"));
  assert.ok(files.filter((f) => f[3].includes("T-Version")).every((f) => f[2] === "teacher"));
});
test("book topics and portal guides are searchable across years", () => {
  assert.ok(findResources(profile, "shs3 circle theorems", 1, "learner", false).some((r) => r.subject === "core_maths"));
  const robot = findResources(profile, "robot control principles", 2, "learner", false).find((r) => r.subject === "robotics");
  assert.equal(robot?.label, "Topic guide");
  assert.equal(robot?.paths.length, 0);
  assert.ok(resources.every((r) => r.paths.length || r.topics.length));
  assert.ok(!resources.some((r) => r.subject !== "social" && r.topics.some((t) => t.includes("historical sketch of Africa"))));
});
