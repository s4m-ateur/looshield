// Tests for lib/dayView.ts: the pure "what the results screen shows" builder.
import { test } from "vitest";
import assert from "node:assert/strict";
import { buildDayView, coverageByDate, hottestHour, nextSafeWindow, planDaysFrom } from "../lib/dayView.ts";
import { assessHours, safeWindows } from "../lib/heat.ts";
import { STRINGS } from "../lib/i18n.ts";
import type { HourPoint, WeatherData } from "../lib/weather.ts";

/** One day of hours: Extreme feels-like (47°C) from 10:00 to 17:00, mild (28°C) otherwise. */
function heatwaveDay(date: string): HourPoint[] {
  return Array.from({ length: 24 }, (_, hour) => {
    const c = hour >= 10 && hour < 18 ? 47 : 28;
    return { time: `${date}T${String(hour).padStart(2, "0")}:00`, date, hour, temp: c, feelsLike: c, humidity: 20, uv: null, wind: 5 };
  });
}

const archive: WeatherData = {
  source: "archive",
  timezone: "Asia/Kolkata",
  utcOffsetSeconds: 19_800,
  hours: [...heatwaveDay("2024-05-26"), ...heatwaveDay("2024-05-27")],
};

test("coverageByDate records the first and last hour of each day", () => {
  const risks = assessHours(archive.hours.filter((h) => h.hour >= 3 && h.hour <= 21), "moderate");
  assert.deepEqual(coverageByDate(risks), {
    "2024-05-26": { first: 3, last: 21 },
    "2024-05-27": { first: 3, last: 21 },
  });
});

test("hottestHour picks the highest feels-like, first one on a tie", () => {
  const risks = assessHours(heatwaveDay("2024-05-26"), "moderate");
  assert.equal(hottestHour(risks)?.hour, 10);
  assert.equal(hottestHour([]), undefined);
});

test("nextSafeWindow: inside a window, a later window, or none left", () => {
  const days = safeWindows(assessHours(heatwaveDay("2024-05-26"), "moderate"));
  const t = STRINGS.en;
  const label = () => "Today";
  assert.deepEqual(nextSafeWindow(days, { date: "2024-05-26", hour: 6 }, t, "en", label), {
    text: t.summary.safeNow("10 AM"),
    found: true,
  });
  assert.deepEqual(nextSafeWindow(days, { date: "2024-05-26", hour: 12 }, t, "en", label), {
    text: t.summary.nextSafe("Today", "6–8 PM"),
    found: true,
  });
  assert.deepEqual(nextSafeWindow(days, { date: "2024-05-26", hour: 20 }, t, "en", label), { text: t.summary.noSafe, found: false });
});

test("planDaysFrom sends compact spans and the peak, at most 3 days", () => {
  const risks = assessHours(heatwaveDay("2024-05-26"), "heavy");
  const [day] = planDaysFrom(safeWindows(risks), risks, () => "Sun, 26 May");
  assert.deepEqual(day, {
    label: "Sun, 26 May",
    safeWindows: [[5, 10], [18, 20]],
    danger: [],
    extreme: [[10, 18]],
    peakFeelsLike: 47,
    peakHour: 10,
  });
});

test("buildDayView for the replay: hottest-hour focus, titles and plan days", () => {
  const view = buildDayView(archive, "heavy", 0, "en");
  assert.ok(view);
  assert.equal(view.replay, true);
  assert.equal(view.nowTime, undefined);
  assert.equal(view.focus.hour, 10);
  assert.equal(view.focus.level, 3);
  assert.equal(view.glanceDay.date, "2024-05-26");
  assert.equal(view.planDays.length, 2);
  assert.equal(view.risks.length, 48);
  assert.match(view.timelineTitle, /26 May.*27 May, 2024/);
  assert.deepEqual(view.future, { hoursNow: 7, hoursFuture: 7, dayPhrase: "on Sun, 26 May" });
});

test("buildDayView with a +°C offset changes what is shown but not the plan data", () => {
  const base = buildDayView(archive, "moderate", 0, "en");
  const warmer = buildDayView(archive, "moderate", 2, "en");
  assert.ok(base && warmer);
  assert.deepEqual(warmer.planDays, base.planDays);
  assert.equal(warmer.risks[0].adjFeelsLike, 30);
  assert.equal(warmer.future.hoursNow, base.future.hoursFuture);
});

test("buildDayView for a live forecast starts at the current hour and marks it", () => {
  const live: WeatherData = { ...archive, source: "forecast" };
  const now = Date.UTC(2024, 4, 26, 2, 30); // 08:00 in India (UTC+5:30)
  const view = buildDayView(live, "moderate", 0, "hi", now);
  assert.ok(view);
  assert.equal(view.nowTime, "2024-05-26T08:00");
  assert.equal(view.risks.length, 40);
  assert.equal(view.labelFor("2024-05-26"), "आज");
  assert.equal(view.nextSafe.found, true);
});

test("buildDayView returns null when the forecast has run out", () => {
  const live: WeatherData = { ...archive, source: "forecast" };
  assert.equal(buildDayView(live, "moderate", 0, "en", Date.UTC(2030, 0, 1)), null);
});
