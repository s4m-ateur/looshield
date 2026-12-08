"use client";

import { useMemo, useRef, useState } from "react";
import DayResults from "@/components/DayResults";
import JobPicker from "@/components/JobPicker";
import { useLang } from "@/components/LangProvider";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import LocationPicker from "@/components/LocationPicker";
import ReplayBanner from "@/components/ReplayBanner";
import ReplayCard from "@/components/ReplayCard";
import RiskInfo from "@/components/RiskInfo";
import StepHeading from "@/components/StepHeading";
import WhyLooShield from "@/components/WhyLooShield";
import { useWeather, type Mode } from "@/hooks/useWeather";
import { buildDayView } from "@/lib/dayView";
import { placeName } from "@/lib/i18n";
import { DEFAULT_JOB, jobById, type JobId } from "@/lib/jobs";
import { REPLAY_HEATWAVE, type Place } from "@/lib/weather";

/** The main screen: pick a place and a job, then see the day's heat risk and safety plan. */
export default function WeatherApp() {
  const { lang, t } = useLang();
  const [place, setPlace] = useState<Place | null>(null);
  const [jobId, setJobId] = useState<JobId>(DEFAULT_JOB);
  const [mode, setMode] = useState<Mode>("live");
  const [offsetC, setOffsetC] = useState(0);
  const { state, load } = useWeather();
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const replay = mode === "replay";

  function selectPlace(p: Place) {
    setPlace(p);
    setMode("live");
    load("live", p);
  }

  function startReplay() {
    setMode("replay");
    load("replay", null);
    // Bring the results (and the banner) into view.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function exitReplay() {
    setMode("live");
    load("live", place);
  }

  // Derived from the fetched data: switching job, language or offset re-scores without refetching.
  const workload = jobById(jobId).workload;
  const data = state.status === "ready" ? state.data : null;
  const view = useMemo(() => (data ? buildDayView(data, workload, offsetC, lang) : null), [data, workload, offsetC, lang]);

  const shownPlace = replay ? REPLAY_HEATWAVE.place : place;
  const shownPlaceName = replay ? t.replay.place : place ? placeName(place, t) : "";

  return (
    <div className="space-y-4">
      <LocationPicker selected={replay ? null : place} onSelect={selectPlace} />
      <JobPicker selected={jobId} onSelect={setJobId} />
      <ReplayCard onStart={startReplay} disabled={replay && state.status !== "error"} />

      <div
        ref={resultsRef}
        className={`scroll-mt-2 space-y-4 transition-colors ${
          replay ? "-mx-4 rounded-none bg-gradient-to-b from-zinc-900 via-red-950 to-zinc-900 px-4 pb-6 sm:mx-0 sm:rounded-3xl" : ""
        }`}
      >
        {replay && <ReplayBanner onExit={exitReplay} />}

        {/* Screen-reader announcement when results arrive. */}
        <p className="sr-only" aria-live="polite">
          {shownPlace && view
            ? t.day.announce(shownPlaceName, t.jobs.label[jobId], view.focusLabel, t.risk.label[view.focus.level], view.nextSafe.text)
            : ""}
        </p>

        <div className={replay ? "pt-1" : "pt-2"}>
          <StepHeading step={3} id="day-heading" dark={replay}>
            {t.day.heading}
          </StepHeading>
        </div>

        {state.status === "idle" && (
          <p className="card text-lg font-semibold text-stone-800">
            <span aria-hidden="true">👆 </span>
            {t.day.idle}
          </p>
        )}

        {state.status === "loading" && <LoadingSkeleton label={t.day.loading} />}

        {state.status === "error" && (
          <div role="alert" className="rounded-3xl bg-red-50 p-5 ring-2 ring-red-300">
            <p className="text-lg font-bold text-red-900">{t.day.errorTitle}</p>
            {/* Weather-service messages are in English, so Hindi readers get the translated generic text. */}
            <p className="mt-1 text-base text-red-900">{lang === "en" && state.message ? state.message : t.day.errorBody}</p>
            <button
              type="button"
              onClick={() => load(mode, place)}
              className="mt-3 min-h-12 rounded-lg bg-red-700 px-5 text-base font-bold text-white hover:bg-red-800"
            >
              {t.day.tryAgain}
            </button>
          </div>
        )}

        {state.status === "ready" && !view && (
          <p role="alert" className="card text-lg text-stone-800">
            {t.day.noData}
          </p>
        )}

        {shownPlace && view && (
          <DayResults
            view={view}
            city={shownPlace.name}
            placeLabel={shownPlaceName}
            jobId={jobId}
            offsetC={offsetC}
            onOffsetChange={setOffsetC}
            dark={replay}
          />
        )}
      </div>

      <WhyLooShield />
      <RiskInfo />
    </div>
  );
}
