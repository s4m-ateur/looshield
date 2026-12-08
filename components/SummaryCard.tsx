import type { DaySummary, DayWindows } from "@/lib/heat";
import { formatHour, formatRange } from "@/lib/format";
import { RISK_STYLE } from "@/components/riskStyles";

type Props = {
  title: string;
  summary: DaySummary;
  windows: DayWindows | undefined;
};

export default function SummaryCard({ title, summary, windows }: Props) {
  const worst = RISK_STYLE[summary.maxLevel];
  const safeHours = windows?.safeHours ?? 0;

  return (
    <section aria-labelledby="summary-heading" className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-loo-100">
      <div className={`${worst.bg} ${worst.text} px-4 py-3`}>
        <h2 id="summary-heading" className="text-lg font-bold">
          {title}
        </h2>
        <p className="mt-1 text-xl font-extrabold">
          <span aria-hidden="true">{worst.icon} </span>Highest risk: {worst.label}
        </p>
        <p className="text-base font-medium">{worst.advice}</p>
      </div>

      <dl className="grid grid-cols-2 gap-px bg-stone-200">
        <div className="bg-white p-3">
          <dt className="text-sm font-semibold text-stone-600">Peak feels-like</dt>
          <dd className="text-3xl font-extrabold">{Math.round(summary.peakFeelsLike)}°C</dd>
          <dd className="text-base text-stone-700">at {formatHour(summary.peakHour)}</dd>
        </div>
        <div className="bg-white p-3">
          <dt className="text-sm font-semibold text-stone-600">Safe work hours</dt>
          <dd className="text-3xl font-extrabold">{safeHours} h</dd>
          <dd className="text-base text-stone-700">
            {windows && windows.windows.length > 0
              ? windows.windows.map((w) => formatRange(w.startHour, w.endHour)).join(", ")
              : "No safe 2-hour block"}
          </dd>
        </div>
        <div className="col-span-2 bg-white p-3">
          <dt className="text-sm font-semibold text-stone-600">Worst hours</dt>
          <dd className="text-lg font-bold">
            {summary.maxLevel >= 2 ? (
              <>
                <span aria-hidden="true">{worst.icon} </span>
                {worst.label}: {summary.worstRanges.map((r) => formatRange(r.startHour, r.endHour)).join(", ")}
              </>
            ) : (
              "No Danger or Extreme hours"
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
