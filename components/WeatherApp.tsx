"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import JobPicker from "@/components/JobPicker";
import LocationPicker from "@/components/LocationPicker";
import ReplayBanner from "@/components/ReplayBanner";
import RiskInfo from "@/components/RiskInfo";
import RiskTimeline from "@/components/RiskTimeline";
import SafeWindows from "@/components/SafeWindows";
import SummaryCard from "@/components/SummaryCard";
import { assessHours, safeWindows, summariseDay } from "@/lib/heat";
import { DEFAULT_JOB, jobById, type JobId } from "@/lib/jobs";
import { dayLabel, formatDate } from "@/lib/format";
import {
  getArchive,
  getForecast,
  localHourNow,
  placeLabel,
  REPLAY_HEATWAVE,
  upcomingHours,
  type Place,
  type WeatherData,
} from "@/lib/weather";

type Status = "idle" | "loading" | "ready" | "error";
type Mode = "live" | "replay";

export default function WeatherApp() {
  const [place, setPlace] = useState<Place | null>(null);
  const [jobId, setJobId] = useState<JobId>(DEFAULT_JOB);
  const [mode, setMode] = useState<Mode>("live");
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
    const risks = assessHours(hours, job.workload);
    const days = safeWindows(risks);

    const coverage: Record<string, { first: number; last: number }> = {};
    for (const h of risks) {
      const c = coverage[h.date];
      coverage[h.date] = c ? { first: Math.min(c.first, h.hour), last: Math.max(c.last, h.hour) } : { first: h.hour, last: h.hour };
    }

    // "At a glance" covers the first day that still has working hours left (today, or tomorrow late at night).
    const glanceDay = days.find((d) => d.coveredWorkHours > 0) ?? days[0];
    const summary = summariseDay(risks.filter((h) => h.date === glanceDay.date));
    const labelFor = (date: string) => dayLabel(date, today);
    return {
      replay,
      risks,
      days,
      coverage,
      glanceDay,
      summary,
      labelFor,
      glanceTitle: replay
        ? `${formatDate(glanceDay.date, true)} at a glance`
        : `${labelFor(glanceDay.date)} at a glance`,
      timelineTitle: replay
        ? `${formatDate(hours[0].date)} – ${formatDate(hours[hours.length - 1].date, true)}, hour by hour`
        : "Next 48 hours, hour by hour",
    };
  }, [data, job.workload]);

  const shownPlace = mode === "replay" ? REPLAY_HEATWAVE.place : place;

  return (
    <div className="space-y-4">
      <LocationPicker selected={mode === "live" ? place : null} onSelect={selectPlace} />
      <JobPicker selected={jobId} onSelect={setJobId} />

      <section className="rounded-2xl bg-loo-50 p-4 ring-2 ring-loo-200">
        <p className="text-base text-stone-800">
          It&apos;s winter, so today&apos;s forecast may look safe. See what LooShield shows during a real heatwave:
        </p>
        <button
          type="button"
          onClick={startReplay}
          disabled={mode === "replay" && status !== "error"}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 to-loo-600 px-4 text-lg font-extrabold text-white shadow hover:from-red-800 hover:to-loo-700 disabled:opacity-60"
        >
          <span aria-hidden="true">🔥</span> Replay May 2024 heatwave
        </button>
        <p className="mt-2 text-sm text-stone-600">
          Real hourly data from Delhi, {formatDate(REPLAY_HEATWAVE.startDate)} – {formatDate(REPLAY_HEATWAVE.endDate, true)}.
        </p>
      </section>

      <div ref={resultsRef} className="scroll-mt-2 space-y-4">
        {mode === "replay" && <ReplayBanner label={REPLAY_HEATWAVE.label} onExit={exitReplay} />}

        {status === "idle" && (
          <p className="rounded-2xl bg-white p-4 text-lg text-stone-700 shadow-sm ring-1 ring-loo-100">
            <span aria-hidden="true">👆 </span>Pick a city above to see the heat risk for the next 48 hours.
          </p>
        )}

        {status === "loading" && <LoadingSkeleton />}

        {status === "error" && (
          <div role="alert" className="rounded-2xl bg-red-50 p-4 ring-2 ring-red-200">
            <p className="text-lg font-bold text-red-900">Couldn&apos;t load the weather</p>
            <p className="mt-1 text-base text-red-900">{error}</p>
            <button
              type="button"
              onClick={() => void load(mode, place)}
              className="mt-3 min-h-12 rounded-lg bg-red-700 px-5 text-base font-bold text-white hover:bg-red-800"
            >
              Try again
            </button>
          </div>
        )}

        {status === "ready" && !view && (
          <p role="alert" className="rounded-2xl bg-white p-4 text-lg text-stone-700 ring-1 ring-loo-100">
            The data for this place has no usable hours. Please try again later or pick another place.
          </p>
        )}

        {status === "ready" && shownPlace && view && (
          <>
            <p className="px-1 text-base text-stone-700">
              <span aria-hidden="true">📍 </span>
              <strong>{placeLabel(shownPlace)}</strong> · {job.icon} {job.label}
            </p>
            {view.summary && <SummaryCard title={view.glanceTitle} summary={view.summary} windows={view.glanceDay} />}
            <RiskTimeline hours={view.risks} labelFor={view.labelFor} title={view.timelineTitle} />
            <SafeWindows days={view.days} labelFor={view.labelFor} coverage={view.coverage} />
          </>
        )}
      </div>

      <RiskInfo />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading the weather data…</span>
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
        <div className="h-6 w-1/2 animate-pulse rounded bg-loo-100" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 animate-pulse rounded bg-loo-100" />
          <div className="h-20 animate-pulse rounded bg-loo-100" />
        </div>
      </div>
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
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
