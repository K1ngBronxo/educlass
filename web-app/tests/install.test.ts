import assert from "node:assert/strict";
import { test } from "node:test";
import { phoneOf } from "../src/lib/install.ts";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const DROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";

test("each phone gets the steps that fit it", () => {
  assert.equal(phoneOf(`${IOS} Version/26.0 Mobile/15E148 Safari/604.1`), "safari");
  assert.equal(phoneOf(`${IOS} CriOS/140.0 Mobile/15E148 Safari/604.1`), "ios-browser");
  assert.equal(phoneOf(`${DROID} Chrome/140.0.0.0 Mobile Safari/537.36`), "android");
  assert.equal(phoneOf(`${DROID} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`), "samsung");
});
test("pages opened inside another app are sent to a real browser", () => {
  assert.equal(phoneOf(`${IOS} Mobile/15E148 Instagram 350.0`), "ios-inside");
  assert.equal(phoneOf(`${IOS} Mobile/15E148`), "ios-inside");
  assert.equal(phoneOf("Mozilla/5.0 (Linux; Android 14; SM-A155F; wv) AppleWebKit/537.36 Version/4.0 Chrome/140 Mobile Safari/537.36"), "android-inside");
});
test("computers are left alone, but an iPad is not a computer", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
  assert.equal(phoneOf(mac), null);
  assert.equal(phoneOf(mac, 5), "safari");
  assert.equal(phoneOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0.0.0 Safari/537.36"), null);
});
