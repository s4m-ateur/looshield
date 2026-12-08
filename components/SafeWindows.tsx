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
    <section aria-labelledby="windows-heading" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
      <h2 id="windows-heading" className="text-lg font-bold">
        <span aria-hidden="true">🕒 </span>Safe work windows
      </h2>
      <p className="mt-1 text-base text-stone-700">
        Best blocks of 2+ hours between 5 AM and 8 PM with Safe or Caution risk.
      </p>

      <ul className="mt-3 space-y-2">
        {shown.map((d) => {
          const cov = coverage[d.date];
          const partial = d.coveredWorkHours < FULL_DAY && cov;
          return (
            <li key={d.date} className="rounded-xl bg-loo-50 p-3 ring-1 ring-loo-100">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold">{labelFor(d.date)}</span>
                <span className="shrink-0 text-base font-semibold text-stone-700">{d.safeHours} safe h</span>
              </div>
              {d.windows.length > 0 ? (
                <p className="mt-1 text-xl font-extrabold text-risk-safe">
                  <span aria-hidden="true">✅ </span>
                  {d.windows.map((w) => formatRange(w.startHour, w.endHour)).join(", ")}
                </p>
              ) : (
                <p className="mt-1 text-lg font-bold text-red-800">
                  <span aria-hidden="true">🚫 </span>No safe 2-hour block. Avoid heavy work; rest in shade often.
                </p>
              )}
              {partial && (
                <p className="mt-1 text-sm text-stone-600">
                  Only {formatRange(Math.max(cov.first, WORK_DAY_START_HOUR), Math.min(cov.last + 1, WORK_DAY_END_HOUR))} is
                  in the data for this day.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
