// Turns fetched weather into everything the results screen shows. Pure: no React, no fetching.
// Switching job, language or the +°C offset just calls buildDayView again on the same data.

import {
  assessHours,
  groupByDate,
  rangesAtLevel,
  safeWindows,
  summariseDay,
  type DaySummary,
  type DayWindows,
  type HourRisk,
  type Workload,
} from "./heat.ts";
import { dayLabel, formatDate, formatHour, formatRange, type Lang } from "./format.ts";
import { futureDayPhrase, STRINGS, type Strings } from "./i18n.ts";
import type { HourSpan, PlanDay } from "./plan.ts";
import { localHourNow, upcomingHours, type HourPoint, type WeatherData } from "./weather.ts";

/** Hours of the live forecast shown on the timeline. */
export const TIMELINE_HOURS = 48;
/** At most this many days are summarised for the safety plan. */
const MAX_PLAN_DAYS = 3;

export type ScoredHour = HourRisk<HourPoint>;
/** First and last hour with data on each date (for "data only covers part of this day" notes). */
export type Coverage = Record<string, { first: number; last: number }>;
export type NextSafe = { text: string; found: boolean };
export type FutureView = { hoursNow: number; hoursFuture: number; dayPhrase: string };

export type DayView = {
  replay: boolean;
  /** Hour-by-hour risk, including any +°C offset. */
  risks: ScoredHour[];
  /** Safe windows per day, including any +°C offset. */
  days: DayWindows[];
  coverage: Coverage;
  /** The day the "at a glance" card describes. */
  glanceDay: DayWindows;
  glanceTitle: string;
  summary: DaySummary | null;
  /** The hour in the big status block: now (live) or the hottest hour (replay). */
  focus: ScoredHour;
  focusLabel: string;
  nextSafe: NextSafe;
  /** Real (+0°C) per-day summary sent to the safety-plan API. */
  planDays: PlanDay[];
  future: FutureView;
  /** The current hour's time in live mode, to mark "Now" on the timeline. */
  nowTime?: string;
  timelineTitle: string;
  labelFor: (date: string) => string;
};

/** First and last hour present for each date. */
export function coverageByDate(hours: readonly ScoredHour[]): Coverage {
  const coverage: Coverage = {};
  for (const h of hours) {
    const c = coverage[h.date];
    coverage[h.date] = c ? { first: Math.min(c.first, h.hour), last: Math.max(c.last, h.hour) } : { first: h.hour, last: h.hour };
  }
  return coverage;
}

/** The hottest hour (by feels-like) of a list; the first one wins a tie. */
export function hottestHour<T extends ScoredHour>(hours: readonly T[]): T | undefined {
  return hours.reduce<T | undefined>((a, b) => (!a || b.adjFeelsLike > a.adjFeelsLike ? b : a), undefined);
}

/**
 * Text for the next safe window at or after the focus hour: "Safe now until 10 AM" when the focus
 * hour is inside a window, otherwise the next window's day and times, or "no safe window" if none is left.
 */
export function nextSafeWindow(
  days: readonly DayWindows[],
  focus: Pick<ScoredHour, "date" | "hour">,
  t: Strings,
  lang: Lang,
  labelFor: (date: string) => string,
): NextSafe {
  for (const d of days) {
    if (d.date < focus.date) continue;
    const w = d.windows.find((win) => d.date > focus.date || win.endHour > focus.hour);
    if (!w) continue;
    const inside = d.date === focus.date && w.startHour <= focus.hour;
    return {
      text: inside
        ? t.summary.safeNow(formatHour(w.endHour, lang))
        : t.summary.nextSafe(labelFor(d.date), formatRange(w.startHour, w.endHour, lang)),
      found: true,
    };
  }
  return { text: t.summary.noSafe, found: false };
}

const toSpan = (r: { startHour: number; endHour: number }): HourSpan => [r.startHour, r.endHour];

/** Compact per-day summary for the safety plan (never the raw weather JSON). */
export function planDaysFrom(
  days: readonly DayWindows[],
  risks: readonly ScoredHour[],
  labelFor: (date: string) => string,
): PlanDay[] {
  const byDate = groupByDate(risks);
  return days
    .filter((d) => d.coveredWorkHours > 0)
    .slice(0, MAX_PLAN_DAYS)
    .map((d) => {
      const dayHours = byDate.get(d.date) ?? [];
      const s = summariseDay(dayHours);
      return {
        label: labelFor(d.date),
        safeWindows: d.windows.map(toSpan),
        danger: rangesAtLevel(dayHours, 2).map(toSpan),
        extreme: rangesAtLevel(dayHours, 3).map(toSpan),
        peakFeelsLike: Math.round(s?.peakFeelsLike ?? 0),
        peakHour: s?.peakHour ?? 12,
      };
    });
}

/**
 * Everything the results screen shows for this data, job, language and +°C offset.
 * Returns null when there are no hours to show (e.g. a forecast that has run out).
 */
export function buildDayView(
  data: WeatherData,
  workload: Workload,
  offsetC: number,
  lang: Lang,
  now: number = Date.now(),
): DayView | null {
  const t = STRINGS[lang];
  const replay = data.source === "archive";
  const hours = replay ? data.hours : upcomingHours(data, TIMELINE_HOURS, now);
  if (hours.length === 0) return null;
  const today = replay ? undefined : localHourNow(data.utcOffsetSeconds, now).slice(0, 10);
  const labelFor = (date: string): string => dayLabel(date, today, lang);

  // Real data (+0°C) drives the safety plan; the "+°C future" view only changes what is shown.
  const baseRisks = assessHours(hours, workload);
  const baseDays = safeWindows(baseRisks);
  const risks = offsetC > 0 ? assessHours(hours, workload, offsetC) : baseRisks;
  const days = offsetC > 0 ? safeWindows(risks) : baseDays;

  // "At a glance" covers the first day that still has working hours left (today, or tomorrow late at night).
  const glanceDay = days.find((d) => d.coveredWorkHours > 0) ?? days[0];
  const glanceHours = risks.filter((h) => h.date === glanceDay.date);

  // Big status block: the current hour (live) or the hottest hour of the first day (replay).
  const focus = replay ? (hottestHour(glanceHours) ?? risks[0]) : risks[0];
  const focusLabel = replay
    ? t.summary.hottest(formatDate(focus.date, false, lang), formatHour(focus.hour, lang))
    : t.summary.rightNow(formatHour(focus.hour, lang));

  return {
    replay,
    risks,
    days,
    coverage: coverageByDate(risks),
    glanceDay,
    glanceTitle: t.summary.atAGlance(replay ? formatDate(glanceDay.date, true, lang) : labelFor(glanceDay.date)),
    summary: summariseDay(glanceHours),
    focus,
    focusLabel,
    nextSafe: nextSafeWindow(days, focus, t, lang, labelFor),
    planDays: planDaysFrom(baseDays, baseRisks, labelFor),
    future: {
      hoursNow: baseDays.find((d) => d.date === glanceDay.date)?.safeHours ?? 0,
      hoursFuture: glanceDay.safeHours,
      dayPhrase: futureDayPhrase(glanceDay.date, today, lang),
    },
    nowTime: replay ? undefined : risks[0].time,
    timelineTitle: replay
      ? t.timeline.replayTitle(formatDate(hours[0].date, false, lang), formatDate(hours[hours.length - 1].date, true, lang))
      : t.timeline.next48,
    labelFor,
  };
}
