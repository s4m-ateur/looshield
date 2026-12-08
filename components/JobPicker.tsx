"use client";

import { JOBS, type JobId } from "@/lib/jobs";

type Props = {
  selected: JobId;
  onSelect: (id: JobId) => void;
};

export default function JobPicker({ selected, onSelect }: Props) {
  return (
    <section aria-labelledby="job-heading" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
      <h2 id="job-heading" className="text-lg font-bold">
        <span aria-hidden="true">👷 </span>2. What work do you do?
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="job-heading">
        {JOBS.map((job) => {
          const active = job.id === selected;
          return (
            <button
              key={job.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(job.id)}
              className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-center ring-2 transition-colors ${
                active ? "bg-loo-700 text-white ring-loo-700" : "bg-white text-ink ring-loo-200 hover:bg-loo-50"
              }`}
            >
              <span aria-hidden="true" className="text-3xl leading-none">
                {job.icon}
              </span>
              <span className="text-base font-bold leading-tight">{job.label}</span>
              <span className={`text-sm ${active ? "text-loo-50" : "text-stone-600"}`}>{job.workloadLabel}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
