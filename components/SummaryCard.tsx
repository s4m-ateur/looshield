import type { DaySummary, DayWindows, HourRisk } from "@/lib/heat";
import { formatHour, formatRange } from "@/lib/format";
import { RISK_STYLE } from "@/components/riskStyles";

type Props = {
  /** The hour shown in the big status block (now, or the hottest hour in replay). */
  focus: HourRisk;
  focusLabel: string;
  /** e.g. "Next safe time to work: Today 6–8 PM"; found=false when there is none. */
  nextSafe: { text: string; found: boolean };
  dayTitle: string;
  summary: DaySummary;
  windows: DayWindows | undefined;
};

export default function SummaryCard({ focus, focusLabel, nextSafe, dayTitle, summary, windows }: Props) {
  const now = RISK_STYLE[focus.level];
  const worst = RISK_STYLE[summary.maxLevel];
  const safeHours = windows?.safeHours ?? 0;

  return (
    <section aria-labelledby="status-heading" className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-loo-800/15 ring-1 ring-loo-100">
      {/* Big status block: understandable in one glance. */}
      <div className={`relative px-5 pb-5 pt-4 ${now.hero}`}>
        <p id="status-heading" className="text-base font-bold uppercase tracking-wide opacity-90">
          {focusLabel}
        </p>
        <div className="mt-1 flex items-center gap-4">
          <span aria-hidden="true" className="text-6xl leading-none drop-shadow motion-safe:animate-[pulse_3s_ease-in-out_infinite]">
            {now.icon}
          </span>
          <div className="min-w-0">
            <p className="text-5xl font-black leading-none tracking-tight">{now.label}</p>
            <p className="mt-1 text-xl font-bold">Feels like {Math.round(focus.adjFeelsLike)}°C</p>
          </div>
        </div>
        <p className="mt-3 text-lg font-semibold leading-snug">{now.advice}</p>
        <p
          className={`mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-base font-extrabold shadow ${
            nextSafe.found ? "text-green-900" : "text-red-900"
          }`}
        >
          <span aria-hidden="true">{nextSafe.found ? "🕒" : "⛔"}</span>
          {nextSafe.text}
        </p>
      </div>

      {/* The day in three numbers. */}
      <div className="p-5">
        <h3 className="text-lg font-extrabold text-ink">{dayTitle}</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-loo-50 p-3 ring-1 ring-loo-100">
            <dt className="text-sm font-bold text-stone-700">
              <span aria-hidden="true">🌡️ </span>Peak feels-like
            </dt>
            <dd className="text-4xl font-black text-loo-800">{Math.round(summary.peakFeelsLike)}°C</dd>
            <dd className="text-base font-semibold text-stone-800">at {formatHour(summary.peakHour)}</dd>
          </div>
          <div className="rounded-2xl bg-green-50 p-3 ring-1 ring-green-200">
            <dt className="text-sm font-bold text-stone-700">
              <span aria-hidden="true">✅ </span>Safe work hours
            </dt>
            <dd className="text-4xl font-black text-green-800">{safeHours} h</dd>
            <dd className="text-base font-semibold text-stone-800">between 5 AM and 8 PM</dd>
          </div>
          <div className={`col-span-2 rounded-2xl p-3 ring-1 ${summary.maxLevel >= 2 ? `${worst.soft} ${worst.ring}` : "bg-green-50 text-green-950 ring-green-200"}`}>
            <dt className="text-sm font-bold">
              <span aria-hidden="true">⛔ </span>Worst hours
            </dt>
            <dd className="mt-0.5 text-xl font-extrabold">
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
      </div>
    </section>
  );
}
