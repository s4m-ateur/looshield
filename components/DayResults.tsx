"use client";

import FutureSlider from "@/components/FutureSlider";
import { useLang } from "@/components/LangProvider";
import RiskTimeline from "@/components/RiskTimeline";
import SafetyPlan from "@/components/SafetyPlan";
import SafeWindows from "@/components/SafeWindows";
import SummaryCard from "@/components/SummaryCard";
import type { DayView } from "@/lib/dayView";
import { offsetLabel } from "@/lib/format";
import { jobById, type JobId } from "@/lib/jobs";
import type { PlanRequest } from "@/lib/plan";

type Props = {
  view: DayView;
  /** City name sent to the safety plan (English, as the geocoder gives it). */
  city: string;
  /** City name shown on screen, in the current language. */
  placeLabel: string;
  jobId: JobId;
  offsetC: number;
  onOffsetChange: (offsetC: number) => void;
  /** Replay mode draws on a dark background. */
  dark: boolean;
};

/** Everything shown once the weather has loaded: chips, summary, timeline, slider, windows, plan. */
export default function DayResults({ view, city, placeLabel, jobId, offsetC, onOffsetChange, dark }: Props) {
  const { t, lang } = useLang();
  const chip = `rounded-full px-3 py-1 ${dark ? "bg-white/15" : "bg-white ring-1 ring-loo-200"}`;
  const planRequest: PlanRequest = { city, jobId, lang, replay: view.replay, days: view.planDays };

  return (
    <>
      <p className={`flex flex-wrap items-center gap-2 text-base font-bold ${dark ? "text-white" : "text-ink"}`}>
        <span className={chip}>
          <span aria-hidden="true">📍 </span>
          {placeLabel}
        </span>
        <span className={chip}>
          <span aria-hidden="true">{jobById(jobId).icon} </span>
          {t.jobs.label[jobId]}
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
      <FutureSlider offset={offsetC} onChange={onOffsetChange} {...view.future} />
      <SafeWindows days={view.days} labelFor={view.labelFor} coverage={view.coverage} />
      {view.planDays.length > 0 && <SafetyPlan request={planRequest} />}
    </>
  );
}
