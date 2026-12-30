import { test } from "node:test";
import assert from "node:assert/strict";
import { dueAt, revisit, aggregate, circuit, grade } from "../src/lib/studio.ts";
import { readCode } from "../src/lib/codes.ts";
test("revision intervals, aggregate and simulator boundaries", () => {
  const missed = {
    at: 0,
    topicId: "topic",
    prompt: "p",
    options: ["a", "b"],
    answer: 1,
    chosen: 0,
    fixed: false,
    explanation: "",
  };
  assert.equal(dueAt(missed), 86400000);
  assert.equal(revisit(missed, true, 0).reviewAt, 3 * 86400000);
  assert.equal(revisit({ ...missed, reviewLevel: 3 }, true, 0).fixed, true);
  assert.equal(revisit({ ...missed, reviewLevel: 3 }, false, 0).reviewLevel, 0);
  assert.equal(aggregate([2, 3, 4], [5, 2, 3, 1]), 15);
  assert.equal(aggregate([2, 0, 4], [1, 2, 3]), null);
  assert.equal(grade(80), "A1");
  assert.equal(grade(75), "A1");
  assert.equal(grade(74), "B2");
  assert.equal(grade(-5), "F9");
  assert.equal(grade(Number.NaN), "F9");
  assert.equal(circuit(10, 10, 10, true).current, 2);
  assert.equal(circuit(10, 10, 10, false).current, 0.5);
  assert.deepEqual(readCode("@Study.Pal"), { kind: "friend", code: "@study.pal" });
});

import sharp from "sharp";
import { prepareAttachment } from "../src/lib/server/study-media.ts";
test("pictures are decoded, resized and re-encoded without EXIF metadata", async () => {
  const image = await sharp({ create: { width: 2800, height: 1600, channels: 3, background: "white" } })
    .withMetadata()
    .jpeg()
    .toBuffer();
  const result = await prepareAttachment(new File([image], "notes.jpg", { type: "image/jpeg" }));
  assert.ok(result.size <= 300000);
  const meta = await sharp(Buffer.from(await result.arrayBuffer())).metadata();
  assert.equal(meta.width, 1280);
  assert.equal(meta.exif, undefined);
  assert.equal(meta.format, "jpeg");
  await assert.rejects(prepareAttachment(new File(["invalid"], "image.png", { type: "image/png" })));
});
