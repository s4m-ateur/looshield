"use client";

import { useState } from "react";
import { RISK_LEVELS, type HourRisk } from "@/lib/heat";
import type { HourPoint } from "@/lib/weather";
import { formatHour } from "@/lib/format";
import { RISK_STYLE } from "@/components/riskStyles";

type Props = {
  hours: HourRisk<HourPoint>[];
  labelFor: (date: string) => string;
  title: string;
};

// Bar height scales with feels-like temperature between these bounds.
const MIN_C = 10;
const MAX_C = 50;
const MIN_PX = 28;
const MAX_PX = 112;
const barHeight = (c: number) =>
  Math.round(MIN_PX + ((Math.min(MAX_C, Math.max(MIN_C, c)) - MIN_C) / (MAX_C - MIN_C)) * (MAX_PX - MIN_PX));

export default function RiskTimeline({ hours, labelFor, title }: Props) {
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
    <section aria-labelledby="timeline-heading" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
      <h2 id="timeline-heading" className="text-lg font-bold">
        <span aria-hidden="true">📊 </span>
        {title}
      </h2>

      {/* Legend */}
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm font-semibold" aria-label="Risk levels">
        {RISK_LEVELS.map((l) => (
          <li key={l} className="flex items-center gap-1">
            <span className={`inline-block h-4 w-4 rounded ${RISK_STYLE[l].bg}`} aria-hidden="true" />
            <span aria-hidden="true">{RISK_STYLE[l].icon}</span>
            {RISK_STYLE[l].label}
          </li>
        ))}
      </ul>

      {/* Whole-period overview: one thin cell per hour. */}
      <div className="mt-3" aria-hidden="true">
        <div className="flex h-7 overflow-hidden rounded-md ring-1 ring-stone-300">
          {hours.map((h) => (
            <div
              key={h.time}
              className={`flex-1 ${RISK_STYLE[h.level].bg} ${h.hour === 0 && h !== hours[0] ? "border-l-2 border-white" : ""} ${
                h.time === selected.time ? "outline-2 -outline-offset-2 outline-loo-500" : ""
              }`}
            />
          ))}
        </div>
        <div className="mt-1 flex text-xs font-semibold text-stone-600">
          {groups.map((g) => (
            <div key={g.date} style={{ flexGrow: g.hours.length }} className="min-w-0 truncate">
              {g.hours.length >= 4 ? labelFor(g.date) : ""}
            </div>
          ))}
        </div>
      </div>

      {/* Selected hour detail */}
      <div className={`mt-3 rounded-xl p-3 ring-2 ${s.soft} ${s.ring}`} aria-live="polite">
        <p className="text-base font-semibold">
          {labelFor(selected.date)}, {formatHour(selected.hour)}
        </p>
        <p className="text-2xl font-extrabold">
          <span aria-hidden="true">{s.icon} </span>
          {s.label}
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-base">
          <div>
            <dt className="inline">Temperature: </dt>
            <dd className="inline font-bold">{Math.round(selected.adjTemp)}°C</dd>
          </div>
          <div>
            <dt className="inline">Feels like: </dt>
            <dd className="inline font-bold">{Math.round(selected.adjFeelsLike)}°C</dd>
          </div>
          <div>
            <dt className="inline">Humidity: </dt>
            <dd className="inline font-bold">{Math.round(selected.humidity)}%</dd>
          </div>
          <div>
            <dt className="inline">Wet-bulb: </dt>
            <dd className="inline font-bold">{selected.wetBulb.toFixed(1)}°C</dd>
          </div>
          {selected.uv !== null && (
            <div>
              <dt className="inline">UV index: </dt>
              <dd className="inline font-bold">{Math.round(selected.uv)}</dd>
            </div>
          )}
          {selected.wind !== null && (
            <div>
              <dt className="inline">Wind: </dt>
              <dd className="inline font-bold">{Math.round(selected.wind)} km/h</dd>
            </div>
          )}
        </dl>
        <p className="mt-2 text-base">{s.advice}</p>
      </div>

      {/* Hour-by-hour bars: scroll sideways inside this box; tap a bar for details. */}
      <p className="mt-3 text-sm text-stone-600">Tap an hour for details. Swipe to see more →</p>
      <div className="scroll-strip -mx-4 mt-1 overflow-x-auto px-4 pb-2">
        <div className="flex w-max gap-3">
          {groups.map((g) => (
            <div key={g.date} role="group" aria-label={labelFor(g.date)}>
              <p className="sticky left-0 mb-1 w-max pr-2 text-sm font-bold text-loo-800">{labelFor(g.date)}</p>
              <div className="flex items-end gap-1">
                {g.hours.map((h) => {
                  const st = RISK_STYLE[h.level];
                  const active = h.time === selected.time;
                  return (
                    <button
                      key={h.time}
                      type="button"
                      onClick={() => setSelectedTime(h.time)}
                      aria-pressed={active}
                      title={`${formatHour(h.hour)} · ${st.label} · ${Math.round(h.adjTemp)}°C, feels like ${Math.round(
                        h.adjFeelsLike,
                      )}°C, humidity ${Math.round(h.humidity)}%`}
                      aria-label={`${labelFor(h.date)} ${formatHour(h.hour)}: ${st.label}, feels like ${Math.round(
                        h.adjFeelsLike,
                      )}°C`}
                      className={`flex w-11 flex-col items-center rounded-lg pt-1 pb-1 ${
                        active ? "bg-loo-100 ring-2 ring-loo-700" : "hover:bg-loo-50"
                      }`}
                    >
                      <span aria-hidden="true" className="text-base leading-none">
                        {st.icon}
                      </span>
                      <span className="mt-0.5 text-xs font-bold">{Math.round(h.adjFeelsLike)}°</span>
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-8 rounded-t ${st.bg}`}
                        style={{ height: barHeight(h.adjFeelsLike) }}
                      />
                      <span className="mt-1 text-[11px] font-semibold leading-tight text-stone-700">
                        {formatHour(h.hour).replace(" ", " ")}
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
