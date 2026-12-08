"use client";

import StepHeading from "@/components/StepHeading";
import { useLang } from "@/components/LangProvider";
import { JOBS, type JobId } from "@/lib/jobs";

type Props = {
  selected: JobId;
  onSelect: (id: JobId) => void;
};

const WORKLOAD_BADGE = {
  heavy: "bg-red-100 text-red-900",
  moderate: "bg-amber-100 text-amber-950",
  light: "bg-green-100 text-green-900",
} as const;

export default function JobPicker({ selected, onSelect }: Props) {
  const { t } = useLang();
  return (
    <section aria-labelledby="job-heading" className="card">
      <StepHeading step={2} id="job-heading">
        {t.jobs.heading}
      </StepHeading>
      <div className="mt-4 grid grid-cols-2 gap-3" role="group" aria-labelledby="job-heading">
        {JOBS.map((job) => {
          const active = job.id === selected;
          return (
            <button
              key={job.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(job.id)}
              className={`relative flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center ring-2 transition-all motion-safe:active:scale-95 ${
                active
                  ? "bg-gradient-to-br from-loo-700 to-red-700 text-white shadow-lg ring-transparent"
                  : "bg-white text-ink ring-loo-200 hover:bg-loo-50 hover:ring-loo-500"
              }`}
            >
              {active && (
                <span aria-hidden="true" className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm font-black text-loo-700">
                  ✓
                </span>
              )}
              <span aria-hidden="true" className="text-4xl leading-none">
                {job.icon}
              </span>
              <span className="text-base font-extrabold leading-tight">{t.jobs.label[job.id]}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-white/20 text-white" : WORKLOAD_BADGE[job.workload]}`}>
                {t.jobs.workload[job.workload]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
