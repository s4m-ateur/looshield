// Tests for small shared helpers: runtime guards, grouping, level runs, labels and the Gemini reply parser.
import { test } from "vitest";
import assert from "node:assert/strict";
import { isFiniteNumber, isIntInRange, isRecord } from "../lib/guards.ts";
import { groupByDate, levelRuns, rangesAtLevel, worseLevel, type RiskLevel } from "../lib/heat.ts";
import { offsetLabel } from "../lib/format.ts";
import { placeName, STRINGS } from "../lib/i18n.ts";
import { isPlanJobId, isPlanResponse } from "../lib/plan.ts";
import { AiUnavailableError, replyText } from "../lib/ai.ts";
import { DEFAULT_CITIES, MY_LOCATION_ID } from "../lib/weather.ts";

test("guards accept only the right shapes", () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord(null), false);
  assert.equal(isFiniteNumber(3.5), true);
  assert.equal(isFiniteNumber(Number.NaN), false);
  assert.equal(isFiniteNumber("3"), false);
  assert.equal(isIntInRange(23, 0, 23), true);
  assert.equal(isIntInRange(24, 0, 23), false);
  assert.equal(isIntInRange(1.5, 0, 23), false);
});

test("groupByDate keeps first-seen date order and the input order inside each day", () => {
  const groups = groupByDate([
    { date: "b", n: 1 },
    { date: "a", n: 2 },
    { date: "b", n: 3 },
  ]);
  assert.deepEqual([...groups.keys()], ["b", "a"]);
  assert.deepEqual(groups.get("b")?.map((x) => x.n), [1, 3]);
});

test("levelRuns splits by level and by missing hours; rangesAtLevel filters them", () => {
  const h = (hour: number, level: RiskLevel) => ({ hour, level });
  const hours = [h(9, 3), h(5, 0), h(6, 0), h(7, 2), h(8, 3), h(11, 3)];
  assert.deepEqual(
    levelRuns(hours).map((r) => [r.startHour, r.endHour, r.level]),
    [[5, 7, 0], [7, 8, 2], [8, 10, 3], [11, 12, 3]],
  );
  assert.deepEqual(rangesAtLevel(hours, 3).map((r) => [r.startHour, r.endHour]), [[8, 10], [11, 12]]);
  assert.deepEqual(levelRuns([]), []);
});

test("worseLevel picks the higher level", () => {
  assert.equal(worseLevel(1, 3), 3);
  assert.equal(worseLevel(2, 0), 2);
});

test("offsetLabel shows whole and half degrees", () => {
  assert.equal(offsetLabel(2), "2");
  assert.equal(offsetLabel(1.5), "1.5");
  assert.equal(offsetLabel(0), "0");
});

test("placeName translates known cities and 'My location'", () => {
  const delhi = DEFAULT_CITIES[0];
  assert.equal(placeName(delhi, STRINGS.en), STRINGS.en.cityName[delhi.id] ?? "Delhi, India");
  assert.match(placeName(delhi, STRINGS.hi), /[ऀ-ॿ]/);
  const me = { id: MY_LOCATION_ID, name: "My location", latitude: 1, longitude: 2 };
  assert.equal(placeName(me, STRINGS.hi), STRINGS.hi.location.myLocation);
  const other = { id: "9", name: "Pune", admin1: "Maharashtra", country: "India", latitude: 18.5, longitude: 73.8 };
  assert.equal(placeName(other, STRINGS.en), "Pune, Maharashtra, India");
});

test("isPlanJobId and isPlanResponse check untrusted values", () => {
  assert.equal(isPlanJobId("farm"), true);
  assert.equal(isPlanJobId("astronaut"), false);
  const plan = { headline: "h", workPlan: ["a"], waterAndBreaks: ["b"], warningSigns: ["c"], emergency: "112 / 108", shareText: "s" };
  assert.equal(isPlanResponse({ plan, source: "ai" }), true);
  assert.equal(isPlanResponse({ plan, source: "other" }), false);
  assert.equal(isPlanResponse({ plan: { ...plan, headline: "" }, source: "ai" }), false);
  assert.equal(isPlanResponse({ plan: { ...plan, workPlan: [1] }, source: "fallback" }), false);
  assert.equal(isPlanResponse(null), false);
});

test("replyText joins answer parts, skips thoughts, and rejects blocked or empty replies", () => {
  const reply = { candidates: [{ content: { parts: [{ text: "x", thought: true }, { text: '{"a":' }, { text: "1}" }] } }] };
  assert.equal(replyText(reply), '{"a":1}');
  assert.throws(() => replyText({ promptFeedback: { blockReason: "SAFETY" } }), AiUnavailableError);
  assert.throws(() => replyText(null), /blocked/);
  assert.throws(() => replyText({ candidates: [{ finishReason: "MAX_TOKENS" }] }), /empty \(MAX_TOKENS\)/);
  assert.throws(() => replyText({}), /empty \(no candidates\)/);
});
