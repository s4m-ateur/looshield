// Heat-risk logic. Pure functions only: no UI, no fetching.
// The thresholds are a SIMPLIFIED HEURISTIC for this prototype, not a medical standard.
// No imports, so it can be reused anywhere (browser, server, tests).

// ---------- Tunable constants ----------

/** Feels-like (apparent temperature, °C) at which each level starts. */
export const FEELS_LIKE_THRESHOLDS = { caution: 32, danger: 39, extreme: 46 } as const;

/** Wet-bulb temperature (°C) at which each level starts. */
export const WET_BULB_THRESHOLDS = { caution: 26, danger: 28, extreme: 31 } as const;

/** Working hours considered for safe windows: hour slots 05:00 up to (not including) 20:00. */
export const WORK_DAY_START_HOUR = 5;
export const WORK_DAY_END_HOUR = 20;

/** A safe window is a run of at least this many hours at or below MAX_SAFE_LEVEL. */
export const MIN_WINDOW_HOURS = 2;
export const MAX_SAFE_LEVEL = 1;

// ---------- Types ----------

/** 0 Safe · 1 Caution · 2 Danger · 3 Extreme */
export type RiskLevel = 0 | 1 | 2 | 3;

export const RISK_LEVELS: readonly RiskLevel[] = [0, 1, 2, 3];

export type Workload = "heavy" | "moderate" | "light";

/** The weather fields the risk logic needs for one hour. */
export type HourInput = {
  /** Local time "YYYY-MM-DDTHH:00". */
  time: string;
  /** Local date "YYYY-MM-DD". */
  date: string;
  /** Local hour 0–23. */
  hour: number;
  temp: number;
  feelsLike: number;
  humidity: number;
};

export type HourRisk<T extends HourInput = HourInput> = T & {
  /** Temperature after any future offset, °C. */
  adjTemp: number;
  /** Feels-like after any future offset, °C. */
  adjFeelsLike: number;
  wetBulb: number;
  /** Level from weather alone, before the workload adjustment. */
  weatherLevel: RiskLevel;
  /** Final level for this job. */
  level: RiskLevel;
};

export type SafeWindow = {
  /** First hour of the window (inclusive). */
  startHour: number;
  /** Hour the window ends (exclusive), e.g. 11 means "until 11:00". */
  endHour: number;
  hours: number;
};

export type DayWindows = {
  date: string;
  windows: SafeWindow[];
  /** Total hours inside safe windows. */
  safeHours: number;
  /** How many working-day hour slots (05–20h) this day has data for. */
  coveredWorkHours: number;
};

// ---------- Wet-bulb ----------

/**
 * Wet-bulb temperature (°C) from air temperature (°C) and relative humidity (%),
 * using the Stull (2011) empirical approximation. Valid roughly for RH 5–99 % and T −20–50 °C.
 */
export function wetBulb(tempC: number, rh: number): number {
  return (
    tempC * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(tempC + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035
  );
}

// ---------- Risk levels ----------

function levelFrom(value: number, t: { caution: number; danger: number; extreme: number }): RiskLevel {
  if (value >= t.extreme) return 3;
  if (value >= t.danger) return 2;
  if (value >= t.caution) return 1;
  return 0;
}

export const levelFromFeelsLike = (feelsLikeC: number): RiskLevel => levelFrom(feelsLikeC, FEELS_LIKE_THRESHOLDS);

export const levelFromWetBulb = (wetBulbC: number): RiskLevel => levelFrom(wetBulbC, WET_BULB_THRESHOLDS);

/** The next level up, capped at Extreme. */
const ONE_LEVEL_WORSE: Readonly<Record<RiskLevel, RiskLevel>> = { 0: 1, 1: 2, 2: 3, 3: 3 };

/** The higher (worse) of two levels. */
export const worseLevel = (a: RiskLevel, b: RiskLevel): RiskLevel => (a >= b ? a : b);

/** Heavy work makes any non-safe hour one level worse (capped at Extreme). */
export function adjustForWorkload(level: RiskLevel, workload: Workload): RiskLevel {
  return workload === "heavy" && level >= 1 ? ONE_LEVEL_WORSE[level] : level;
}

/**
 * Risk for one hour. `offsetC` (for the "+°C future" view) is added to both the
 * temperature and the feels-like temperature before scoring; humidity is kept as is.
 */
export function riskFor<T extends HourInput>(hour: T, workload: Workload, offsetC = 0): HourRisk<T> {
  const adjTemp = hour.temp + offsetC;
  const adjFeelsLike = hour.feelsLike + offsetC;
  const wb = wetBulb(adjTemp, hour.humidity);
  // The worse of the two signals: dry heat shows up in feels-like, humid heat in wet-bulb.
  const weatherLevel = worseLevel(levelFromFeelsLike(adjFeelsLike), levelFromWetBulb(wb));
  return {
    ...hour,
    adjTemp,
    adjFeelsLike,
    wetBulb: wb,
    weatherLevel,
    level: adjustForWorkload(weatherLevel, workload),
  };
}

/** Risk for every hour of a list (see riskFor). */
export function assessHours<T extends HourInput>(hours: readonly T[], workload: Workload, offsetC = 0): HourRisk<T>[] {
  return hours.map((h) => riskFor(h, workload, offsetC));
}

// ---------- Grouping ----------

/** Hours grouped by local date, in first-seen order; each group keeps the input order. */
export function groupByDate<T extends { date: string }>(hours: readonly T[]): Map<string, T[]> {
  const byDate = new Map<string, T[]>();
  for (const h of hours) {
    const group = byDate.get(h.date);
    if (group) group.push(h);
    else byDate.set(h.date, [h]);
  }
  return byDate;
}

// ---------- Safe work windows ----------

const isWorkHour = (hour: number) => hour >= WORK_DAY_START_HOUR && hour < WORK_DAY_END_HOUR;

/**
 * Safe work windows per day: runs of consecutive hours between 05:00 and 20:00 with
 * level ≤ MAX_SAFE_LEVEL, at least MIN_WINDOW_HOURS long. A missing hour breaks a run.
 * Days are returned in date order, windows sorted by start time.
 */
export function safeWindows(hours: readonly HourRisk[]): DayWindows[] {
  const byDate = groupByDate(hours);
  const days: DayWindows[] = [];
  for (const date of [...byDate.keys()].sort()) {
    const work = (byDate.get(date) ?? []).filter((h) => isWorkHour(h.hour)).sort((a, b) => a.hour - b.hour);

    const windows: SafeWindow[] = [];
    let runStart: number | null = null;
    let prevHour: number | null = null;

    const closeRun = () => {
      if (runStart !== null && prevHour !== null) {
        const len = prevHour + 1 - runStart;
        if (len >= MIN_WINDOW_HOURS) windows.push({ startHour: runStart, endHour: prevHour + 1, hours: len });
      }
      runStart = null;
    };

    for (const h of work) {
      const contiguous = prevHour !== null && h.hour === prevHour + 1;
      if (h.level <= MAX_SAFE_LEVEL) {
        if (runStart === null || !contiguous) {
          closeRun();
          runStart = h.hour;
        }
      } else {
        closeRun();
      }
      prevHour = h.hour;
    }
    closeRun();

    days.push({
      date,
      windows,
      safeHours: windows.reduce((sum, w) => sum + w.hours, 0),
      coveredWorkHours: work.length,
    });
  }
  return days;
}

// ---------- Summaries ----------

export type HourRange = { startHour: number; endHour: number; level: RiskLevel };

/**
 * Split one day's hours into runs of consecutive hours at the same level, in time order
 * (end hour exclusive). A missing hour also starts a new run.
 */
export function levelRuns(hours: readonly Pick<HourRisk, "hour" | "level">[]): HourRange[] {
  const runs: HourRange[] = [];
  for (const h of [...hours].sort((a, b) => a.hour - b.hour)) {
    const last = runs[runs.length - 1];
    if (last && last.level === h.level && last.endHour === h.hour) last.endHour = h.hour + 1;
    else runs.push({ startHour: h.hour, endHour: h.hour + 1, level: h.level });
  }
  return runs;
}

/** Consecutive runs of hours (within one day's list) at exactly `level`. */
export function rangesAtLevel(hours: readonly Pick<HourRisk, "hour" | "level">[], level: RiskLevel): HourRange[] {
  return levelRuns(hours).filter((r) => r.level === level);
}

export type DaySummary = {
  date: string;
  peakFeelsLike: number;
  peakHour: number;
  maxLevel: RiskLevel;
  /** Ranges at the day's worst level (empty when the worst is Safe). */
  worstRanges: HourRange[];
  /** Hours at Danger or above. */
  dangerHours: number;
};

/** Peak feels-like, worst level and worst hours for one day's hours (null when empty). */
export function summariseDay(hours: readonly HourRisk[]): DaySummary | null {
  if (hours.length === 0) return null;
  let peak = hours[0];
  let maxLevel: RiskLevel = 0;
  for (const h of hours) {
    if (h.adjFeelsLike > peak.adjFeelsLike) peak = h;
    if (h.level > maxLevel) maxLevel = h.level;
  }
  return {
    date: hours[0].date,
    peakFeelsLike: peak.adjFeelsLike,
    peakHour: peak.hour,
    maxLevel,
    worstRanges: maxLevel > 0 ? rangesAtLevel(hours, maxLevel) : [],
    dangerHours: hours.filter((h) => h.level >= 2).length,
  };
}

// ---------------------------------------------------------------------------
// "+°C future" view (stretch feature)
// ---------------------------------------------------------------------------

/** Steps offered by the future slider, °C added to temperature and feels-like. */
export const FUTURE_OFFSETS = [0, 0.5, 1, 1.5, 2] as const;
export const MAX_FUTURE_OFFSET = 2;

/** Safe working hours on one day (05:00–20:00 windows), now and with `offsetC` added. */
export function safeHoursWithOffset(
  hours: readonly HourInput[],
  workload: Workload,
  offsetC: number,
  date: string,
): { now: number; future: number } {
  const count = (o: number) => safeWindows(assessHours(hours, workload, o)).find((d) => d.date === date)?.safeHours ?? 0;
  return { now: count(0), future: count(offsetC) };
}