import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayLabel, formatHour, formatRange } from "../lib/format.ts";

test("formatHour uses a 12-hour clock", () => {
  assert.equal(formatHour(0), "12 AM");
  assert.equal(formatHour(5), "5 AM");
  assert.equal(formatHour(12), "12 PM");
  assert.equal(formatHour(14), "2 PM");
  assert.equal(formatHour(24), "12 AM");
});

test("formatRange shares the AM/PM suffix when it can", () => {
  assert.equal(formatRange(6, 11), "6–11 AM");
  assert.equal(formatRange(18, 20), "6–8 PM");
  assert.equal(formatRange(11, 14), "11 AM–2 PM");
  assert.equal(formatRange(10, 12), "10 AM–12 PM");
  assert.equal(formatRange(5, 20), "5 AM–8 PM");
});

test("dayLabel says Today / Tomorrow relative to the place's date, and handles month ends", () => {
  assert.equal(addDays("2024-05-31", 1), "2024-06-01");
  assert.equal(addDays("2024-12-31", 1), "2025-01-01");
  assert.equal(dayLabel("2026-12-09", "2026-12-09"), "Today");
  assert.equal(dayLabel("2026-12-10", "2026-12-09"), "Tomorrow");
  assert.match(dayLabel("2026-12-11", "2026-12-09"), /11 Dec/);
});
