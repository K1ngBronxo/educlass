import assert from "node:assert/strict";
import { test } from "node:test";
import { classLink, readCode } from "../src/lib/codes.ts";
import { claims, distinct, pairs, shuffle } from "../src/lib/games.ts";
import { mix, readFeed } from "../src/lib/news.ts";
import { videoSearch } from "../src/lib/videos.ts";

const q = (n: number) => ({ prompt: `Q${n}`, options: ["a", "b", "c", "d"], answer: n % 4, explanation: "" });

test("one box reads friend, group and quiz codes however they are typed", () => {
  assert.deepEqual(readCode(" f-abcd efgh "), { kind: "friend", code: "F-ABCDEFGH" });
  assert.deepEqual(readCode("G2345JKMN"), { kind: "group", code: "G-2345JKMN" });
  assert.deepEqual(readCode("123 456"), { kind: "quiz", code: "123456" });
  for (const bad of ["", "12345", "F-ABCDEFG0", "X-ABCDEFGH", "F-ABCDEFGHJ"]) assert.equal(readCode(bad), null, bad);
});

test("a class can only lead to a video room we know", () => {
  assert.equal(classLink("meet.google.com/abc-defg-hij"), "https://meet.google.com/abc-defg-hij");
  assert.ok(classLink("https://us02web.zoom.us/j/123?pwd=x"));
  for (const bad of ["", "https://evilzoom.us/j/1", "https://zoom.us.evil.com/j/1", "http://zoom.us/j/1", "javascript:alert(1)", "https://zoom.us@evil.com/x", "https://a:b@zoom.us/j/1", "https://zoom.us/"]) {
    assert.equal(classLink(bad), null, bad);
  }
});

test("a claim is true exactly when it shows the right answer", () => {
  const all = claims([q(1), q(1), q(2), q(3), q(4), q(5)], 12);
  assert.equal(all.length, 5);
  for (const c of all) assert.equal(c.isTrue, c.shown === c.question.answer);
  assert.equal(distinct([q(1), q(1)]).length, 1);
  assert.deepEqual(shuffle([1, 2, 3]).sort(), [1, 2, 3]);
});

test("every matching card has one partner only", () => {
  const cards = [
    { id: "1", front: "a", back: "x" },
    { id: "2", front: "b", back: "x" },
    { id: "3", front: "c", back: "z" },
    { id: "4", front: "z", back: "k" },
  ];
  for (let i = 0; i < 40; i++) {
    const sides = pairs(cards, 4).flatMap((p) => [p.front, p.back]);
    assert.equal(new Set(sides).size, sides.length);
  }
});

test("headlines keep only the publisher's own links, newest first", () => {
  const item = (title: string, link: string, date: string) => `<item>\n<title>${title}</title><link>${link}</link><pubDate>${date}</pubDate></item>`;
  const xml = [
    item("Teachers&#8217; quarters &amp; more", "https://www.myjoyonline.com/a/", "Sat, 26 Dec 2026 04:04:00 +0000"),
    item("<![CDATA[WAEC releases WASSCE results]]>", "https://www.myjoyonline.com/b/", "Mon, 28 Dec 2026 04:04:00 +0000"),
    item("Elsewhere", "https://evilmyjoyonline.com/c", "Mon, 28 Dec 2026 04:04:00 +0000"),
    item("Script", "javascript:alert(1)", "Mon, 28 Dec 2026 04:04:00 +0000"),
    item("No date", "https://www.myjoyonline.com/d/", ""),
  ].join("");
  const out = mix(readFeed(`<rss><title>Feed</title>${xml}</rss>`, "MyJoyOnline", "myjoyonline.com"), Date.parse("2026-12-29T12:00:00Z"));
  assert.deepEqual(out.map((s) => s.title), ["WAEC releases WASSCE results", "Teachers’ quarters & more"]);
  assert.deepEqual(out.map((s) => s.shs), [true, false]);
});

test("a video search carries the topic and subject", () => {
  assert.equal(new URL(videoSearch("Ohm's law", "Physics")).searchParams.get("search_query"), "Ohm's law Physics WASSCE SHS lesson");
});
