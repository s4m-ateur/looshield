"use client";

import { FEELS_LIKE_THRESHOLDS as F, WET_BULB_THRESHOLDS as W } from "@/lib/heat";
import { useLang } from "@/components/LangProvider";

export default function RiskInfo() {
  const { t } = useLang();
  const i = t.info;
  return (
    <details className="group rounded-3xl bg-white shadow-lg shadow-loo-800/10 ring-1 ring-loo-100">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-lg font-bold">
        <span>
          <span aria-hidden="true">ℹ️ </span>
          {i.heading}
        </span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3 px-4 pb-4 text-base leading-relaxed text-stone-800">
        <p>
          {i.heuristic[0]}
          <strong>{i.heuristic[1]}</strong>
          {i.heuristic[2]}
        </p>
        <p>
          {i.intro[0]}
          <strong>{i.intro[1]}</strong>
          {i.intro[2]}
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>{i.feelsTitle}</strong>
            {i.feels(F.caution, F.danger, F.extreme)}
          </li>
          <li>
            <strong>{i.wetTitle}</strong>
            {i.wet(W.caution, W.danger, W.extreme)}
          </li>
        </ul>
        <p>
          <strong>{i.heavyTitle}</strong>
          {i.heavy}
        </p>
        <p>
          <strong>{i.windowTitle}</strong>
          {i.window}
        </p>
      </div>
    </details>
  );
}
