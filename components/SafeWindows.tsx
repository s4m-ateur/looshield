import { WORK_DAY_END_HOUR, WORK_DAY_START_HOUR, type DayWindows } from "@/lib/heat";
import { formatRange } from "@/lib/format";

type Props = {
  days: DayWindows[];
  labelFor: (date: string) => string;
  /** Hours each day actually has data for, to explain partial days. */
  coverage: Record<string, { first: number; last: number }>;
};

const FULL_DAY = WORK_DAY_END_HOUR - WORK_DAY_START_HOUR;

export default function SafeWindows({ days, labelFor, coverage }: Props) {
  const shown = days.filter((d) => d.coveredWorkHours > 0);

  return (
    <section aria-labelledby="windows-heading" className="card">
      <h2 id="windows-heading" className="flex items-center gap-2 text-xl font-extrabold">
        <span aria-hidden="true">🕒</span>Best times to work
      </h2>
      <p className="mt-1 text-base text-stone-800">2+ hours in a row, 5 AM to 8 PM, at Safe or Caution.</p>

      <ul className="mt-4 space-y-3">
        {shown.map((d) => {
          const cov = coverage[d.date];
          const partial = d.coveredWorkHours < FULL_DAY && cov;
          const none = d.windows.length === 0;
          return (
            <li
              key={d.date}
              className={`rounded-2xl p-4 ring-2 ${none ? "bg-red-50 ring-red-200" : "bg-green-50 ring-green-200"}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold text-ink">{labelFor(d.date)}</span>
                <span
                  className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-extrabold ${
                    none ? "bg-red-700 text-white" : "bg-green-800 text-white"
                  }`}
                >
                  {d.safeHours} safe h
                </span>
              </div>
              {none ? (
                <p className="mt-2 text-lg font-bold text-red-900">
                  <span aria-hidden="true">🚫 </span>No safe 2-hour block. Avoid heavy work; rest in shade often.
                </p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2" aria-label={`Safe windows, ${labelFor(d.date)}`}>
                  {d.windows.map((w) => (
                    <li
                      key={w.startHour}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-risk-safe px-3 text-lg font-extrabold text-white shadow-sm"
                    >
                      <span aria-hidden="true">✓</span>
                      {formatRange(w.startHour, w.endHour)}
                    </li>
                  ))}
                </ul>
              )}
              {partial && (
                <p className="mt-2 text-sm font-medium text-stone-700">
                  Only {formatRange(Math.max(cov.first, WORK_DAY_START_HOUR), Math.min(cov.last + 1, WORK_DAY_END_HOUR))} is in
                  the data for this day.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
