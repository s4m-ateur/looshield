// Small display helpers for times and dates, in English or Hindi.
// Keep this file free of imports so the tests can run it directly under Node's type stripping.

export type Lang = "en" | "hi";

const h12 = (h: number) => (h % 12 === 0 ? 12 : h % 12);
const period = (h: number) => (h % 24 < 12 ? "AM" : "PM");

/** Hindi part of day for an hour: सुबह (4–11), दोपहर (12–15), शाम (16–19), रात (20–3). */
function hiPeriod(h: number): string {
  const x = ((h % 24) + 24) % 24;
  if (x >= 4 && x < 12) return "सुबह";
  if (x >= 12 && x < 16) return "दोपहर";
  if (x >= 16 && x < 20) return "शाम";
  return "रात";
}

/** 14 → "2 PM" / "दोपहर 2 बजे"; 0 → "12 AM" / "रात 12 बजे". */
export function formatHour(hour: number, lang: Lang = "en"): string {
  if (lang === "hi") return `${hiPeriod(hour)} ${h12(hour)} बजे`;
  return `${h12(hour)} ${period(hour)}`;
}

/** A +°C offset for display: 1 → "1", 1.5 → "1.5". */
export const offsetLabel = (offsetC: number): string => (Number.isInteger(offsetC) ? String(offsetC) : offsetC.toFixed(1));

/**
 * Range with an exclusive end: (6, 11) → "6–11 AM" / "सुबह 6–11 बजे",
 * (11, 14) → "11 AM–2 PM" / "सुबह 11 बजे – दोपहर 2 बजे", (18, 20) → "6–8 PM" / "शाम 6–8 बजे".
 */
export function formatRange(startHour: number, endHour: number, lang: Lang = "en"): string {
  if (lang === "hi") {
    // The end hour is exclusive, so judge its part of day by the last hour inside the range.
    if (hiPeriod(startHour) === hiPeriod(endHour - 1) && endHour - startHour < 12) {
      return `${hiPeriod(startHour)} ${h12(startHour)}–${h12(endHour)} बजे`;
    }
    return `${formatHour(startHour, "hi")} – ${formatHour(endHour, "hi")}`;
  }
  if (period(startHour) === period(endHour) && endHour - startHour < 12) {
    return `${h12(startHour)}–${h12(endHour)} ${period(endHour)}`;
  }
  return `${formatHour(startHour)}–${formatHour(endHour)}`;
}

/** "2024-05-26" → "Sun, 26 May" / "रवि, 26 मई" (no time-zone shifts: the date is already local). */
export function formatDate(date: string, withYear = false, lang: Lang = "en"): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

/** Add days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Today" / "आज", "Tomorrow" / "कल", or a short date, relative to `today` (omit `today` for plain dates). */
export function dayLabel(date: string, today?: string, lang: Lang = "en"): string {
  if (today) {
    if (date === today) return lang === "hi" ? "आज" : "Today";
    if (date === addDays(today, 1)) return lang === "hi" ? "कल" : "Tomorrow";
  }
  return formatDate(date, false, lang);
}
