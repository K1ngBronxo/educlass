import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { stressWord, studyTime, suggestMinutes } from "../src/lib/about.ts";
import { markMatch, searchSchools } from "../src/lib/schools.ts";
import type { SchoolRow } from "../src/lib/schools.ts";

const { regions, schools } = JSON.parse(readFileSync(new URL("../src/data/schools.json", import.meta.url), "utf8")) as {
  regions: string[];
  schools: SchoolRow[];
};
const first = (q: string) => searchSchools(schools, regions, q)[0]?.name;

test("the school list covers every region and has clean rows", () => {
  assert.equal(regions.length, 16);
  assert.ok(schools.length > 1000);
  for (const [name, town, r] of schools) {
    assert.ok(name.length > 3 && regions[r], name);
    assert.doesNotMatch(name + town, /\d{7}|Box /);
  }
});

test("schools are found the way students type them", () => {
  assert.equal(first("prempeh"), "Prempeh College");
  assert.equal(first("wesley girls cape coast"), "Wesley Girls Senior High, Cape Coast");
  assert.equal(first("st augustines"), "St. Augustine's College, Cape Coast");
  assert.equal(first("presec"), "Presby Boys Senior High, Legon");
  assert.match(first("Tamale SHS"), /Tamale/);
  assert.deepEqual(searchSchools(schools, regions, "zzzz"), []);
  assert.deepEqual(searchSchools(schools, regions, "  "), []);
});

test("matching letters are marked without breaking the name", () => {
  const parts = markMatch("Prempeh College", "prem (");
  assert.equal(parts.map((p) => p.text).join(""), "Prempeh College");
  assert.ok(parts[0].hit);
});

test("study time is added up honestly", () => {
  assert.equal(studyTime(1, 30), "30 minutes");
  assert.equal(studyTime(2, 30), "1 hour");
  assert.equal(studyTime(18, 45), "13 hours");
  assert.equal(suggestMinutes(null), 30);
  assert.equal(suggestMinutes(5), 60);
  assert.equal(stressWord(0), "Calm");
  assert.equal(stressWord(100), "Panicking");
});
