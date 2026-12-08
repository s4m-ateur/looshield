// Quick checks for lib/heat.ts. Run with: npm run test:heat
// Uses Node's built-in test runner and TypeScript type stripping (Node 22.6+), no extra packages.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assessHours,
  levelFromFeelsLike,
  levelFromWetBulb,
  riskFor,
  safeHoursWithOffset,
  safeWindows,
  summariseDay,
  wetBulb,
  type HourInput,
  type RiskLevel,
} from "../lib/heat.ts";

const close = (actual: number, expected: number, tol: number, msg?: string) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg ?? ""} expected ${expected} ± ${tol}, got ${actual.toFixed(3)}`);

/** Build an hour whose weather alone gives the requested level (dry air, so feels-like decides). */
function hourAt(date: string, hour: number, level: RiskLevel): HourInput {
  const feelsLike = [25, 35, 42, 48][level];
  return { time: `${date}T${String(hour).padStart(2, "0")}:00`, date, hour, temp: feelsLike, feelsLike, humidity: 10 };
}

test("wet-bulb matches Stull (2011) reference values", () => {
  close(wetBulb(20, 50), 13.7, 0.05, "20°C / 50%:"); // worked example in Stull's paper
  close(wetBulb(35, 75), 31.1, 0.2, "35°C / 75%:");
  close(wetBulb(30, 99), 30, 0.3, "near-saturated air ≈ air temperature:");
  close(wetBulb(45, 10), 21.4, 0.3, "very dry heat:");
});

test("wet-bulb rises with temperature and with humidity", () => {
  assert.ok(wetBulb(40, 40) > wetBulb(35, 40));
  assert.ok(wetBulb(35, 80) > wetBulb(35, 40));
});

test("feels-like thresholds: <32 safe, 32–39 caution, 39–46 danger, ≥46 extreme", () => {
  assert.equal(levelFromFeelsLike(31.9), 0);
  assert.equal(levelFromFeelsLike(32), 1);
  assert.equal(levelFromFeelsLike(38.9), 1);
  assert.equal(levelFromFeelsLike(39), 2);
  assert.equal(levelFromFeelsLike(45.9), 2);
  assert.equal(levelFromFeelsLike(46), 3);
});

test("wet-bulb thresholds: <26 safe, 26–28 caution, 28–31 danger, ≥31 extreme", () => {
  assert.equal(levelFromWetBulb(25.9), 0);
  assert.equal(levelFromWetBulb(26), 1);
  assert.equal(levelFromWetBulb(28), 2);
  assert.equal(levelFromWetBulb(30.9), 2);
  assert.equal(levelFromWetBulb(31), 3);
});

test("risk takes the higher of feels-like and wet-bulb levels", () => {
  // Humid heat: feels-like 30 (safe) but wet-bulb ≈ 30 (danger) → danger.
  const humid = riskFor({ time: "2024-06-01T14:00", date: "2024-06-01", hour: 14, temp: 33, feelsLike: 30, humidity: 80 }, "moderate");
  assert.equal(humid.weatherLevel, 2);
  // Dry heat: feels-like 47 (extreme), wet-bulb ≈ 22 (safe) → extreme.
  const dry = riskFor({ time: "2024-05-27T15:00", date: "2024-05-27", hour: 15, temp: 46, feelsLike: 47, humidity: 10 }, "moderate");
  assert.equal(dry.weatherLevel, 3);
});

test("heavy work adds one level when not safe; moderate and light unchanged", () => {
  const safe = hourAt("2024-05-26", 6, 0);
  const caution = hourAt("2024-05-26", 9, 1);
  const extreme = hourAt("2024-05-26", 14, 3);
  assert.equal(riskFor(safe, "heavy").level, 0);
  assert.equal(riskFor(caution, "heavy").level, 2);
  assert.equal(riskFor(extreme, "heavy").level, 3);
  assert.equal(riskFor(caution, "moderate").level, 1);
  assert.equal(riskFor(caution, "light").level, 1);
});

test("future offset is added to temperature and feels-like", () => {
  const h = { time: "2024-05-26T10:00", date: "2024-05-26", hour: 10, temp: 37, feelsLike: 38, humidity: 20 };
  assert.equal(riskFor(h, "moderate").level, 1);
  const warmer = riskFor(h, "moderate", 1.5);
  assert.equal(warmer.adjFeelsLike, 39.5);
  assert.equal(warmer.level, 2);
});

test("safe windows: runs of ≥2 hours at level ≤1 between 05:00 and 20:00", () => {
  const d = "2024-05-26";
  // Levels by hour 0–23.
  const levels: RiskLevel[] = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 2, 0, 0, 0, 0, 0];
  const hours = levels.map((lvl, h) => hourAt(d, h, lvl));
  const [day] = safeWindows(assessHours(hours, "moderate"));
  assert.equal(day.date, d);
  // 05–10 safe/caution → 5–10. 17 alone (1 h) is too short. 19 alone inside work hours (19→20) is too short.
  assert.deepEqual(day.windows.map((w) => [w.startHour, w.endHour]), [[5, 10]]);
  assert.equal(day.safeHours, 5);
  assert.equal(day.coveredWorkHours, 15);
});

test("safe windows: heavy work turns caution hours unsafe", () => {
  const d = "2024-05-26";
  const levels: RiskLevel[] = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 2, 0, 0, 0, 0, 0];
  const [day] = safeWindows(assessHours(levels.map((lvl, h) => hourAt(d, h, lvl)), "heavy"));
  assert.deepEqual(day.windows.map((w) => [w.startHour, w.endHour]), [[5, 7]]);
});

test("safe windows: split per day, a missing hour breaks a run, evening windows end at 20:00", () => {
  const hours: HourInput[] = [];
  for (let h = 0; h < 24; h++) hours.push(hourAt("2024-05-26", h, h >= 11 && h <= 16 ? 3 : 0));
  for (let h = 0; h < 24; h++) if (h !== 8) hours.push(hourAt("2024-05-27", h, 0)); // 08:00 missing
  const days = safeWindows(assessHours(hours, "light"));
  assert.equal(days.length, 2);
  assert.deepEqual(days[0].windows.map((w) => [w.startHour, w.endHour]), [[5, 11], [17, 20]]);
  assert.equal(days[0].safeHours, 9);
  assert.deepEqual(days[1].windows.map((w) => [w.startHour, w.endHour]), [[5, 8], [9, 20]]);
});

test("day summary finds the peak and the worst hours", () => {
  const d = "2024-05-26";
  const levels: RiskLevel[] = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 2, 0, 0, 0, 0, 0];
  const s = summariseDay(assessHours(levels.map((lvl, h) => hourAt(d, h, lvl)), "moderate"));
  assert.ok(s);
  assert.equal(s.maxLevel, 3);
  assert.equal(s.peakHour, 12);
  assert.deepEqual(s.worstRanges.map((r) => [r.startHour, r.endHour]), [[12, 15]]);
  assert.equal(s.dangerHours, 8);
});

test("safe windows: an all-safe day gives one 5 AM–8 PM window; no data gives no days", () => {
  const d = "2024-12-09";
  const [day] = safeWindows(assessHours(Array.from({ length: 24 }, (_, h) => hourAt(d, h, 0)), "heavy"));
  assert.deepEqual(day.windows.map((w) => [w.startHour, w.endHour]), [[5, 20]]);
  assert.equal(day.safeHours, 15);
  assert.deepEqual(safeWindows([]), []);
});

test("safe windows: a day with only night hours has no covered work hours", () => {
  const d = "2024-12-09";
  const [day] = safeWindows(assessHours([21, 22, 23].map((h) => hourAt(d, h, 0)), "moderate"));
  assert.equal(day.coveredWorkHours, 0);
  assert.deepEqual(day.windows, []);
});

test("heavy work never goes above Extreme, even with a future offset", () => {
  const h = { time: "2024-05-27T14:00", date: "2024-05-27", hour: 14, temp: 47, feelsLike: 47, humidity: 10 };
  assert.equal(riskFor(h, "heavy", 2).level, 3);
});

test("future offset: +1.5°C pushes 38°C feels-like hours from Caution to Danger", () => {
  const date = "2024-05-26";
  const day: HourInput[] = [];
  for (let h = 0; h < 24; h++) {
    const feelsLike = h >= 5 && h < 8 ? 30 : 38;
    day.push({ time: `${date}T${String(h).padStart(2, "0")}:00`, date, hour: h, temp: feelsLike, feelsLike, humidity: 10 });
  }
  assert.deepEqual(safeHoursWithOffset(day, "moderate", 0, date), { now: 15, future: 15 });
  assert.deepEqual(safeHoursWithOffset(day, "moderate", 1.5, date), { now: 15, future: 3 });
  assert.equal(riskFor(day[12], "moderate", 1.5).adjFeelsLike, 39.5);
  // An unknown date has no safe hours rather than throwing.
  assert.deepEqual(safeHoursWithOffset(day, "moderate", 1, "2024-05-27"), { now: 0, future: 0 });
});