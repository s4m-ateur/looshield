"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import JobPicker from "@/components/JobPicker";
import LocationPicker from "@/components/LocationPicker";
import ReplayBanner from "@/components/ReplayBanner";
import RiskInfo from "@/components/RiskInfo";
import RiskTimeline from "@/components/RiskTimeline";
import FutureSlider, { offsetLabel } from "@/components/FutureSlider";
import SafeWindows from "@/components/SafeWindows";
import SummaryCard from "@/components/SummaryCard";
import { assessHours, rangesAtLevel, safeWindows, summariseDay } from "@/lib/heat";
import type { HourSpan, PlanDay, PlanRequest } from "@/lib/plan";
import SafetyPlan from "@/components/SafetyPlan";
import { DEFAULT_JOB, jobById, type JobId } from "@/lib/jobs";
import { dayLabel, formatDate, formatHour, formatRange } from "@/lib/format";
import StepHeading from "@/components/StepHeading";
import WhyLooShield from "@/components/WhyLooShield";
import { useLang } from "@/components/LangProvider";
import { placeName } from "@/components/LocationPicker";
import {
  getArchive,
  getForecast,
  localHourNow,
  REPLAY_HEATWAVE,
  upcomingHours,
  type Place,
  type WeatherData,
} from "@/lib/weather";

type Status = "idle" | "loading" | "ready" | "error";
type Mode = "live" | "replay";

export default function WeatherApp() {
  const { lang, t } = useLang();
  const [place, setPlace] = useState<Place | null>(null);
  const [jobId, setJobId] = useState<JobId>(DEFAULT_JOB);
  const [mode, setMode] = useState<Mode>("live");
  const [offsetC, setOffsetC] = useState(0);
  const [data, setData] = useState<WeatherData | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async (m: Mode, p: Place | null) => {
    abortRef.current?.abort();
    if (m === "live" && !p) {
      setData(null);
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setError(null);
    setData(null);
    try {
      const result =
        m === "replay"
          ? await getArchive(
              REPLAY_HEATWAVE.place.latitude,
              REPLAY_HEATWAVE.place.longitude,
              REPLAY_HEATWAVE.startDate,
              REPLAY_HEATWAVE.endDate,
              controller.signal,
            )
          : await getForecast(p!.latitude, p!.longitude, controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      setStatus("ready");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  function selectPlace(p: Place) {
    setPlace(p);
    setMode("live");
    void load("live", p);
  }

  function startReplay() {
    setMode("replay");
    void load("replay", null);
    // Bring the results (and the banner) into view.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function exitReplay() {
    setMode("live");
    void load("live", place);
  }

  const job = jobById(jobId);

  // Everything below is derived from the fetched data; switching job re-scores without refetching.
  const view = useMemo(() => {
    if (!data) return null;
    const replay = data.source === "archive";
    const hours = replay ? data.hours : upcomingHours(data, 48);
    if (hours.length === 0) return null;
    const today = replay ? undefined : localHourNow(data.utcOffsetSeconds).slice(0, 10);
    // Real data (+0°C) drives the safety plan; the "+°C future" view only changes what is shown.
    const baseRisks = assessHours(hours, job.workload);
    const baseDays = safeWindows(baseRisks);
    const risks = offsetC > 0 ? assessHours(hours, job.workload, offsetC) : baseRisks;
    const days = offsetC > 0 ? safeWindows(risks) : baseDays;

    const coverage: Record<string, { first: number; last: number }> = {};
    for (const h of risks) {
      const c = coverage[h.date];
      coverage[h.date] = c ? { first: Math.min(c.first, h.hour), last: Math.max(c.last, h.hour) } : { first: h.hour, last: h.hour };
    }

    // "At a glance" covers the first day that still has working hours left (today, or tomorrow late at night).
    const glanceDay = days.find((d) => d.coveredWorkHours > 0) ?? days[0];
    const summary = summariseDay(risks.filter((h) => h.date === glanceDay.date));
    const labelFor = (date: string) => dayLabel(date, today, lang);

    // Big status block: the current hour (live) or the hottest hour of the first day (replay).
    const glanceHours = risks.filter((h) => h.date === glanceDay.date);
    const focus = replay
      ? glanceHours.reduce((a, b) => (b.adjFeelsLike > a.adjFeelsLike ? b : a), glanceHours[0] ?? risks[0])
      : risks[0];
    const focusLabel = replay
      ? t.summary.hottest(formatDate(focus.date, false, lang), formatHour(focus.hour, lang))
      : t.summary.rightNow(formatHour(focus.hour, lang));

    // Next safe window at or after the focus hour.
    let nextSafe = { text: t.summary.noSafe, found: false };
    for (const d of days) {
      if (d.date < focus.date) continue;
      const w = d.windows.find((win) => d.date > focus.date || win.endHour > focus.hour);
      if (w) {
        const inside = d.date === focus.date && w.startHour <= focus.hour;
        nextSafe = {
          text: inside
            ? t.summary.safeNow(formatHour(w.endHour, lang))
            : t.summary.nextSafe(labelFor(d.date), formatRange(w.startHour, w.endHour, lang)),
          found: true,
        };
        break;
      }
    }

    // Compact per-day summary for the safety plan (never the raw weather JSON).
    const span = (r: { startHour: number; endHour: number }): HourSpan => [r.startHour, r.endHour];
    const planDays: PlanDay[] = baseDays
      .filter((d) => d.coveredWorkHours > 0)
      .slice(0, 3)
      .map((d) => {
        const dh = baseRisks.filter((h) => h.date === d.date);
        const s = summariseDay(dh);
        return {
          label: labelFor(d.date),
          safeWindows: d.windows.map(span),
          danger: rangesAtLevel(dh, 2).map(span),
          extreme: rangesAtLevel(dh, 3).map(span),
          peakFeelsLike: Math.round(s?.peakFeelsLike ?? 0),
          peakHour: s?.peakHour ?? 12,
        };
      });

    const future = {
      hoursNow: baseDays.find((d) => d.date === glanceDay.date)?.safeHours ?? 0,
      hoursFuture: glanceDay.safeHours,
      dayPhrase:
        !replay && glanceDay.date === today
          ? t.future.today
          : t.future.onDay(replay ? formatDate(glanceDay.date, false, lang) : labelFor(glanceDay.date)),
    };

    return {
      replay,
      planDays,
      future,
      risks,
      days,
      coverage,
      glanceDay,
      summary,
      labelFor,
      focus,
      focusLabel,
      nextSafe,
      nowTime: replay ? undefined : risks[0].time,
      glanceTitle: t.summary.atAGlance(replay ? formatDate(glanceDay.date, true, lang) : labelFor(glanceDay.date)),
      timelineTitle: replay
        ? t.timeline.replayTitle(
            formatDate(hours[0].date, false, lang),
            formatDate(hours[hours.length - 1].date, true, lang),
          )
        : t.timeline.next48,
    };
  }, [data, job.workload, lang, t, offsetC]);

  const shownPlace = mode === "replay" ? REPLAY_HEATWAVE.place : place;
  const shownPlaceName = mode === "replay" ? t.replay.place : place ? placeName(place, t) : "";
  const jobLabel = t.jobs.label[jobId];

  return (
    <div className="space-y-4">
      <LocationPicker selected={mode === "live" ? place : null} onSelect={selectPlace} />
      <JobPicker selected={jobId} onSelect={setJobId} />

      {/* Demo: replay a real heatwave */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-red-950 to-loo-800 p-5 text-white shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-loo-500/40 blur-2xl motion-safe:animate-pulse"
        />
        <p className="relative text-sm font-extrabold uppercase tracking-wider text-yellow-300">{t.replay.kicker}</p>
        <p className="relative mt-1 text-lg font-bold leading-snug">
          {t.replay.text}
        </p>
        <button
          type="button"
          onClick={startReplay}
          disabled={mode === "replay" && status !== "error"}
          className="relative mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-300 to-amber-400 px-4 text-xl font-black text-ink shadow-lg transition-transform hover:from-yellow-200 hover:to-amber-300 disabled:opacity-60 motion-safe:active:scale-95"
        >
          <span aria-hidden="true">🔥</span> {t.replay.button}
        </button>
        <p className="relative mt-2 text-sm font-medium text-orange-100">
          {t.replay.note(
            formatDate(REPLAY_HEATWAVE.startDate, false, lang),
            formatDate(REPLAY_HEATWAVE.endDate, true, lang),
          )}
        </p>
      </section>

      <div
        ref={resultsRef}
        className={`scroll-mt-2 space-y-4 transition-colors ${
          mode === "replay" ? "-mx-4 rounded-none bg-gradient-to-b from-zinc-900 via-red-950 to-zinc-900 px-4 pb-6 sm:mx-0 sm:rounded-3xl" : ""
        }`}
      >
        {mode === "replay" && <ReplayBanner onExit={exitReplay} />}

        {/* Screen-reader announcement when results arrive. */}
        <p className="sr-only" aria-live="polite">
          {status === "ready" && shownPlace && view
            ? t.day.announce(shownPlaceName, jobLabel, view.focusLabel, t.risk.label[view.focus.level], view.nextSafe.text)
            : ""}
        </p>

        <div className={mode === "replay" ? "pt-1" : "pt-2"}>
          <StepHeading step={3} id="day-heading" dark={mode === "replay"}>
            {t.day.heading}
          </StepHeading>
        </div>

        {status === "idle" && (
          <p className="card text-lg font-semibold text-stone-800">
            <span aria-hidden="true">👆 </span>
            {t.day.idle}
          </p>
        )}

        {status === "loading" && <LoadingSkeleton label={t.day.loading} />}

        {status === "error" && (
          <div role="alert" className="rounded-3xl bg-red-50 p-5 ring-2 ring-red-300">
            <p className="text-lg font-bold text-red-900">{t.day.errorTitle}</p>
            <p className="mt-1 text-base text-red-900">{lang === "en" && error ? error : t.day.errorBody}</p>
            <button
              type="button"
              onClick={() => void load(mode, place)}
              className="mt-3 min-h-12 rounded-lg bg-red-700 px-5 text-base font-bold text-white hover:bg-red-800"
            >
              {t.day.tryAgain}
            </button>
          </div>
        )}

        {status === "ready" && !view && (
          <p role="alert" className="card text-lg text-stone-800">
            {t.day.noData}
          </p>
        )}

        {status === "ready" && shownPlace && view && (
          <>
            <p
              className={`flex flex-wrap items-center gap-2 text-base font-bold ${
                mode === "replay" ? "text-white" : "text-ink"
              }`}
            >
              <span className={`rounded-full px-3 py-1 ${mode === "replay" ? "bg-white/15" : "bg-white ring-1 ring-loo-200"}`}>
                <span aria-hidden="true">📍 </span>
                {shownPlaceName}
              </span>
              <span className={`rounded-full px-3 py-1 ${mode === "replay" ? "bg-white/15" : "bg-white ring-1 ring-loo-200"}`}>
                <span aria-hidden="true">{job.icon} </span>
                {jobLabel}
              </span>
            </p>
            {offsetC > 0 && (
              <p className="rounded-2xl bg-red-700 px-4 py-2 text-base font-extrabold text-white shadow" role="status">
                {t.future.badge(offsetLabel(offsetC))}
              </p>
            )}
            {view.summary && (
              <SummaryCard
                focus={view.focus}
                focusLabel={view.focusLabel}
                nextSafe={view.nextSafe}
                dayTitle={view.glanceTitle}
                summary={view.summary}
                windows={view.glanceDay}
              />
            )}
            <RiskTimeline
              hours={view.risks}
              labelFor={view.labelFor}
              title={offsetC > 0 ? `${view.timelineTitle} · +${offsetLabel(offsetC)}°C` : view.timelineTitle}
              nowTime={view.nowTime}
            />
            <FutureSlider offset={offsetC} onChange={setOffsetC} {...view.future} />
            <SafeWindows days={view.days} labelFor={view.labelFor} coverage={view.coverage} />
            {view.planDays.length > 0 && (
              <SafetyPlan
                request={
                  {
                    city: shownPlace.name,
                    jobId,
                    lang,
                    replay: view.replay,
                    days: view.planDays,
                  } satisfies PlanRequest
                }
              />
            )}
          </>
        )}
      </div>

      <WhyLooShield />
      <RiskInfo />
    </div>
  );
}

function LoadingSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{label}</span>
      <div className="card space-y-3">
        <div className="h-6 w-1/2 animate-pulse rounded bg-loo-100" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 animate-pulse rounded bg-loo-100" />
          <div className="h-20 animate-pulse rounded bg-loo-100" />
        </div>
      </div>
      <div className="card space-y-3">
        <div className="h-6 w-2/3 animate-pulse rounded bg-loo-100" />
        <div className="h-7 animate-pulse rounded bg-loo-100" />
        <div className="flex items-end gap-1">
          {[40, 60, 80, 100, 90, 70, 50, 40].map((h, i) => (
            <div key={i} className="w-8 animate-pulse rounded-t bg-loo-100" style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  );
}
