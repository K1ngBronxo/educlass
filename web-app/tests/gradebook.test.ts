import { test } from "node:test";
import assert from "node:assert/strict";
import { questionStats, study, type Pupil, type Task } from "../src/lib/gradebook.ts";
import { fileName, kindFromName, looksRight } from "../src/lib/file-kinds.ts";
import { paragraphs } from "../src/lib/office.ts";
import { csv } from "../src/lib/report.ts";
import { howToEarn, LOCKS, PART_IDS, PARTS, readLook, writeLook } from "../src/lib/avatar.ts";

const pupil = (uid: string, joined = 0): Pupil => ({ uid, name: uid, avatar: "", label: "", joined });
const task = (id: string, over: Partial<Task>, scores: Record<string, number | null>): Task => ({
  id, kind: "homework", title: id, body: "", due: 0, topic: "", at: Number(id), file: null, questions: [], ...over,
  results: Object.entries(scores).map(([uid, score]) => ({ id: uid + id, uid, score, response: "", at: Number(id), feedback: "", answers: [] })),
});

test("a teacher is told who needs help, and why", () => {
  const items = [
    task("1", { topic: "Cells" }, { a: 90, b: 90, c: 40 }),
    task("2", { topic: "Cells" }, { a: 90, b: 88, c: null }),
    task("3", { topic: "Waves" }, { a: 90, b: 60 }),
    task("4", { due: 50 }, { a: 90, b: 62, c: 50 }),
  ];
  const s = study(items, [pupil("a"), pupil("b"), pupil("c"), pupil("late", 60)], 100);
  assert.deepEqual(s.support.map((p) => p.uid), ["b", "c"]);
  assert.match(s.support[0].reasons.join(), /fell by 28/);
  assert.match(s.support[1].reasons.join(), /average is 45%/);
  assert.equal(s.pupils.find((p) => p.uid === "late")!.missing.length, 0, "work due before joining is not missing");
  assert.equal(s.toMark, 1);
  assert.equal(s.topics.find((t) => t.topic === "Waves")!.score, 75);
});

test("quiz answers are counted per question", () => {
  const t = task("1", { kind: "quiz", questions: [{ prompt: "?", options: ["a", "b", "c", "d"], answer: 1 }] }, { a: 100, b: 0, old: 0 });
  t.results[0].answers = [1];
  t.results[1].answers = [2];
  assert.deepEqual(questionStats(t)[0].picks, [0, 1, 1, 0]);
  assert.equal(questionStats(t)[0].right, 50);
});

test("files are known by what is in them, not only by name", () => {
  const bytes = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)));
  assert.equal(kindFromName("Notes.PDF"), "pdf");
  assert.equal(kindFromName("me.jpeg"), "jpg");
  for (const bad of ["a.html", "a.svg", "a.exe", "a.pdf.js", "pdf", "a.constructor"]) assert.equal(kindFromName(bad), "", bad);
  assert.ok(looksRight("pdf", bytes("255044462d312e34")));
  assert.ok(!looksRight("pdf", bytes("3c68746d6c3e")));
  assert.ok(!looksRight("docx", bytes("255044462d312e34")));
  assert.ok(!looksRight("webp", bytes("524946460000000041564920")));
  assert.ok(!looksRight("txt", bytes("4100")));
  assert.equal(fileName("../../etc/pass\u202ewd.pdf"), "etc pass wd.pdf");
});

test("words come out of Word and PowerPoint paragraphs", () => {
  const xml = `<w:p w:rsid="1"><w:pPr><w:b/></w:pPr><w:r><w:t xml:space="preserve">Force &amp; </w:t></w:r><w:r><w:t>mass</w:t></w:r></w:p><w:p/><w:p><w:r><w:t>H&#x2082;O</w:t><w:tab/><w:t>water</w:t></w:r></w:p>`;
  assert.equal(paragraphs(xml, "w"), "Force & mass\nH₂O\twater");
  assert.equal(paragraphs("<a:p><a:r><a:t>Slide</a:t></a:r></a:p>", "a"), "Slide");
});

test("a downloaded table cannot run as a formula", () => {
  assert.equal(csv([["=1+1", "a,b", 5, 'say "hi"']]), "\ufeff'=1+1,\"a,b\",5,\"say \"\"hi\"\"\"");
});

test("every locked avatar part exists, says how to earn it, and codes read back", () => {
  for (const p of PART_IDS) for (const n of Object.keys(LOCKS[p] ?? {})) {
    assert.ok(Number(n) < PARTS[p].length && Number(n) > 0);
    assert.ok(howToEarn(p, Number(n)));
  }
  for (let i = 0; i < 200; i++) {
    const look = readLook("", `s${i}`);
    assert.deepEqual(readLook(writeLook(look)), look);
  }
});
