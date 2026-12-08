"use client";

import { useState } from "react";
import { RISK_LEVELS, type HourRisk } from "@/lib/heat";
import type { HourPoint } from "@/lib/weather";
import { formatHour, formatRange } from "@/lib/format";
import { RISK_STYLE } from "@/components/riskStyles";
import { useLang } from "@/components/LangProvider";

type Props = {
  hours: HourRisk<HourPoint>[];
  labelFor: (date: string) => string;
  title: string;
  /** Time of the current hour (live mode) to mark as "Now". */
  nowTime?: string;
};

// Bar height scales with feels-like temperature between these bounds.
const MIN_C = 10;
const MAX_C = 50;
const MIN_PX = 28;
const MAX_PX = 120;
const barHeight = (c: number) =>
  Math.round(MIN_PX + ((Math.min(MAX_C, Math.max(MIN_C, c)) - MIN_C) / (MAX_C - MIN_C)) * (MAX_PX - MIN_PX));

/** Runs of consecutive hours at the same risk level, e.g. 10–18 h Extreme (end hour exclusive). */
function levelRuns(hours: HourRisk<HourPoint>[]) {
  const runs: { start: number; end: number; level: HourRisk<HourPoint>["level"] }[] = [];
  for (const h of hours) {
    const last = runs[runs.length - 1];
    if (last && last.level === h.level && last.end === h.hour) last.end = h.hour + 1;
    else runs.push({ start: h.hour, end: h.hour + 1, level: h.level });
  }
  return runs;
}

export default function RiskTimeline({ hours, labelFor, title, nowTime }: Props) {
  const { t, lang } = useLang();
  const tl = t.timeline;
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const selected = hours.find((h) => h.time === selectedTime) ?? hours[0];

  // Group consecutive hours by date for the day headers.
  const groups: { date: string; hours: HourRisk<HourPoint>[] }[] = [];
  for (const h of hours) {
    const last = groups[groups.length - 1];
    if (last && last.date === h.date) last.hours.push(h);
    else groups.push({ date: h.date, hours: [h] });
  }

  if (!selected) return null;
  const s = RISK_STYLE[selected.level];

  return (
    <section aria-labelledby="timeline-heading" className="card">
      <h2 id="timeline-heading" className="flex items-center gap-2 text-xl font-extrabold">
        <span aria-hidden="true">📊</span>
        {title}
      </h2>

      {/* Legend chips */}
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={t.risk.levelsAria}>
        {RISK_LEVELS.map((l) => (
          <li key={l} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${RISK_STYLE[l].bg} ${RISK_STYLE[l].text}`}>
            <span aria-hidden="true">{RISK_STYLE[l].icon}</span>
            {t.risk.label[l]}
          </li>
        ))}
      </ul>

      {/* Text version for screen readers: the visual strips below are hidden from them. */}
      <div className="sr-only">
        <h3>{tl.textSummary}</h3>
        <ul>
          {groups.map((g) => (
            <li key={g.date}>
              {labelFor(g.date)}:{" "}
              {levelRuns(g.hours)
                .map((r) => `${formatRange(r.start, r.end, lang)} ${t.risk.label[r.level]}`)
                .join("; ")}
            </li>
          ))}
        </ul>
      </div>

      {/* Whole-period overview: one cell per hour, day separators, "now" marker. */}
      <div className="mt-4" aria-hidden="true">
        <div className="flex h-10 gap-0.5 overflow-hidden rounded-xl bg-stone-300 p-0.5 shadow-inner">
          {groups.map((g, gi) => (
            <div key={g.date} className={`flex ${gi > 0 ? "ml-1" : ""}`} style={{ flexGrow: g.hours.length, flexBasis: 0 }}>
              {g.hours.map((h, i) => (
                <div
                  key={h.time}
                  className={`relative flex-1 ${RISK_STYLE[h.level].bg} ${i === 0 ? "rounded-l-lg" : ""} ${
                    i === g.hours.length - 1 ? "rounded-r-lg" : ""
                  }`}
                >
                  {h.time === selected.time && <span className="absolute inset-0 rounded-sm ring-2 ring-inset ring-loo-500" />}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-1 text-xs font-bold text-stone-800">
          {groups.map((g) => (
            <div key={g.date} style={{ flexGrow: g.hours.length, flexBasis: 0 }} className="min-w-0 truncate">
              {g.hours.length >= 5 ? labelFor(g.date) : ""}
            </div>
          ))}
        </div>
      </div>

      {/* Selected hour detail */}
      <div className={`mt-4 rounded-2xl p-4 ring-2 ${s.soft} ${s.ring}`} aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-bold">
            {labelFor(selected.date)}, {formatHour(selected.hour, lang)}
            {selected.time === nowTime && (
              <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-xs font-extrabold uppercase text-white">{tl.now}</span>
            )}
          </p>
        </div>
        <p className="mt-1 flex items-center gap-2 text-3xl font-black">
          <span aria-hidden="true">{s.icon}</span>
          {t.risk.label[selected.level]}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-base">
          <Stat label={tl.temperature} value={`${Math.round(selected.adjTemp)}°C`} />
          <Stat label={tl.feelsLike} value={`${Math.round(selected.adjFeelsLike)}°C`} />
          <Stat label={tl.humidity} value={`${Math.round(selected.humidity)}%`} />
          <Stat label={tl.wetBulb} value={`${selected.wetBulb.toFixed(1)}°C`} />
          {selected.uv !== null && <Stat label={tl.uv} value={String(Math.round(selected.uv))} />}
          {selected.wind !== null && <Stat label={tl.wind} value={`${Math.round(selected.wind)} km/h`} />}
        </dl>
        <p className="mt-3 text-base font-semibold">{t.risk.advice[selected.level]}</p>
      </div>

      {/* Hour-by-hour bars: scroll sideways inside this box; tap a bar for details. */}
      <p className="mt-4 text-sm font-semibold text-stone-800">
        {tl.hint} <span aria-hidden="true">→</span>
      </p>
      <div className="scroll-strip -mx-5 mt-2 overflow-x-auto px-5 pb-3">
        <div className="flex w-max">
          {groups.map((g, gi) => (
            <div
              key={g.date}
              role="group"
              aria-label={labelFor(g.date)}
              className={gi > 0 ? "ml-3 border-l-2 border-dashed border-loo-200 pl-3" : ""}
            >
              <p className="mb-2 w-max rounded-full bg-loo-100 px-3 py-0.5 text-sm font-extrabold text-loo-800">
                {labelFor(g.date)}
              </p>
              <div className="flex items-end gap-1">
                {g.hours.map((h) => {
                  const st = RISK_STYLE[h.level];
                  const active = h.time === selected.time;
                  const isNow = h.time === nowTime;
                  return (
                    <button
                      key={h.time}
                      type="button"
                      onClick={() => setSelectedTime(h.time)}
                      aria-pressed={active}
                      title={`${formatHour(h.hour, lang)} · ${t.risk.label[h.level]} · ${Math.round(h.adjTemp)}°C, ${tl.feelsLike} ${Math.round(
                        h.adjFeelsLike,
                      )}°C, ${tl.humidity} ${Math.round(h.humidity)}%`}
                      aria-label={tl.barLabel(labelFor(h.date), formatHour(h.hour, lang), isNow, t.risk.label[h.level], Math.round(h.adjFeelsLike))}
                      className={`relative flex w-11 flex-col items-center rounded-xl pb-1 pt-1 transition-colors ${
                        active ? "bg-loo-100 ring-2 ring-loo-700" : "hover:bg-loo-50"
                      }`}
                    >
                      <span
                        className={`mb-0.5 rounded px-1 text-[10px] font-black uppercase leading-4 ${
                          isNow ? "bg-ink text-white" : "invisible"
                        }`}
                      >
                        {tl.now}
                      </span>
                      <span aria-hidden="true" className="text-base leading-none">
                        {st.icon}
                      </span>
                      <span className="mt-0.5 text-xs font-extrabold text-ink">{Math.round(h.adjFeelsLike)}°</span>
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-8 rounded-t-lg shadow-sm ${st.bg}`}
                        style={{ height: barHeight(h.adjFeelsLike) }}
                      />
                      <span className="mt-1 text-[11px] font-bold leading-tight text-stone-800">
                        {lang === "hi" ? formatHour(h.hour, lang) : formatHour(h.hour).replace(" ", "\u00a0")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/70 px-3 py-1.5">
      <dt className="text-xs font-bold uppercase tracking-wide opacity-80">{label}</dt>
      <dd className="text-lg font-extrabold">{value}</dd>
    </div>
  );
}
