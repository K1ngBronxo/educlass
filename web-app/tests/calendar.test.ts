import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, addMonths, monthsBetween, sameDayIn, weeksOf } from "../src/lib/calendar.ts";

test("months are laid out Monday to Sunday", () => {
  const march = weeksOf("2027-03"); // 1 March 2027 is a Monday
  assert.equal(march[0][0], "2027-03-01");
  assert.deepEqual(march.at(-1), ["2027-03-29", "2027-03-30", "2027-03-31", null, null, null, null]);
  const may = weeksOf("2027-05"); // starts on a Saturday, so it needs six rows
  assert.equal(may.length, 6);
  assert.deepEqual(may[0], [null, null, null, null, null, "2027-05-01", "2027-05-02"]);
  assert.equal(weeksOf("2028-02").flat().filter(Boolean).length, 29);
});

test("moving by days and months crosses years and short months", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
  assert.equal(sameDayIn("2027-01-31", 1), "2027-02-28");
  assert.equal(sameDayIn("2027-03-30", -1), "2027-02-28");
  assert.equal(monthsBetween("2026-12", "2027-03"), 3);
});
