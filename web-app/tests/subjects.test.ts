import assert from "node:assert/strict";
import { test } from "node:test";
import schools from "../src/data/schools.json" with { type: "json" };
import { STARTER_PACKS, startersFor } from "../src/data/starter.ts";
import { CORE, courseSubjects, kindOf, mySubjects, offeredSubjects, SCHOOL_KINDS, SUBJECTS } from "../src/lib/subjects.ts";
import { videoSearch } from "../src/lib/videos.ts";

const all = Object.values(SCHOOL_KINDS).flatMap((k) => k.programmes);
const known = new Set(SUBJECTS.map((s) => s.id));
const me = (programme: string, subjects: string[] = []) => ({ programme, subjects });

test("programmes and subjects are well formed", () => {
  assert.equal(known.size, SUBJECTS.length);
  assert.equal(new Set(all.map((p) => p.name)).size, all.length);
  for (const p of all) {
    assert.ok(p.name.length <= 40, p.name); // The server keeps 40 characters.
    for (const id of courseSubjects(p.name)) assert.ok(known.has(id), `${p.name}: ${id}`);
  }
});

test("starter notes stay inside the student's course", () => {
  const ids = STARTER_PACKS.flatMap((p) => [p.subjectId, ...(p.alsoFor ?? [])]);
  for (const id of ids) assert.ok(known.has(id), id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of all) {
    const course = courseSubjects(p.name);
    const got = startersFor(mySubjects(me(p.name)));
    assert.ok(got.every((g) => course.includes(g.subjectId)), p.name);
    assert.ok(got.some((g) => !CORE.includes(g.subjectId)), `${p.name} has nothing of its own`);
  }
  const titles = (p: string, s: string[] = []) => startersFor(mySubjects(me(p, s))).map((x) => x.subjectId);
  assert.ok(!titles("General Arts").includes("physics"));
  assert.ok(!titles("Welding and Fabrication").includes("government"));
  assert.ok(titles("General Arts", ["physics"]).includes("physics")); // Chosen by hand, so it shows.
  assert.deepEqual(titles("", ["french"]), []);
});

test("the kind of school comes from what they picked, then the school's name", () => {
  const at = (school: string, form = "", programme = "") => kindOf({ school, form, programme });
  assert.equal(at("Kumasi Technical Institute"), "institute");
  assert.equal(at("Kumasi Technical Institute", "SHS 1"), "shs");
  assert.equal(at("", "Private candidate", "Cosmetology"), "institute");
  assert.equal(at("Ada Senior High/Technical"), "shs");
  assert.equal(at(""), "shs");
  for (const [name] of schools.schools as unknown as [string][]) {
    if (/senior high/i.test(name)) assert.equal(at(name), "shs", name);
    if (/(technical|vocational) institute/i.test(name) && !/senior/i.test(name)) assert.equal(at(name), "institute", name);
  }
});

test("SHS students are not offered institute trades", () => {
  assert.ok(offeredSubjects(me("General Science")).every((s) => !s.trade));
  assert.ok(offeredSubjects(me("Cosmetology")).some((s) => s.trade));
  assert.ok(offeredSubjects(me("")).some(s=>s.trade));
  assert.ok(!offeredSubjects(me("")).some(s=>s.id==="woodwork"));
});

test("videos for a trade are not searched as WASSCE lessons", () => {
  assert.equal(new URL(videoSearch("Porosity", "Welding and Fabrication", true)).searchParams.get("search_query"), "Porosity Welding and Fabrication lesson");
});

test("STEM and TVET lead to appropriate subjects and library resources",()=>{
 assert.ok(courseSubjects("STEM").includes("robotics"));
 assert.ok(startersFor(["computing"]).some(p=>p.pack.id==="robotics"));
 assert.equal(kindOf({form:"",programme:"",school:"A TVET College"}),"institute");
 assert.ok(courseSubjects("Welding and Fabrication").includes("t_welding"));
});
