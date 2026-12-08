// Small display helpers (English for now; Hindi comes with the language toggle).

const h12 = (h: number) => (h % 12 === 0 ? 12 : h % 12);
const period = (h: number) => (h % 24 < 12 ? "AM" : "PM");

/** 14 → "2 PM", 0 → "12 AM", 24 → "12 AM". */
export function formatHour(hour: number): string {
  return `${h12(hour)} ${period(hour)}`;
}

/** Range with an exclusive end: (6, 11) → "6–11 AM", (11, 14) → "11 AM–2 PM", (18, 20) → "6–8 PM". */
export function formatRange(startHour: number, endHour: number): string {
  if (period(startHour) === period(endHour) && endHour - startHour < 12) {
    return `${h12(startHour)}–${h12(endHour)} ${period(endHour)}`;
  }
  return `${formatHour(startHour)}–${formatHour(endHour)}`;
}

/** "2024-05-26" → "Sun 26 May" (no time-zone shifts: the date is already local to the place). */
export function formatDate(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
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

/** "Today", "Tomorrow" or "Thu 10 Dec", relative to `today` (omit `today` for plain dates). */
export function dayLabel(date: string, today?: string): string {
  if (today) {
    if (date === today) return "Today";
    if (date === addDays(today, 1)) return "Tomorrow";
  }
  return formatDate(date);
}
