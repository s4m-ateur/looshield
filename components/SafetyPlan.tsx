"use client";

import { useLang } from "@/components/LangProvider";
import ReadAloud from "@/components/ReadAloud";
import ShareButton from "@/components/ShareButton";
import { usePlan } from "@/hooks/usePlan";
import type { PlanRequest } from "@/lib/plan";

type Props = {
  request: PlanRequest;
};

/** The safety plan card: AI-written when available, otherwise the rule-based plan with a retry button. */
export default function SafetyPlan({ request }: Props) {
  const { t } = useLang();
  const p = t.plan;
  const { plan: current, retry } = usePlan(request);

  return (
    <section aria-labelledby="plan-heading" aria-busy={!current} className="card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plan-heading" className="flex items-center gap-2 text-xl font-extrabold">
          <span aria-hidden="true">📋</span>
          {p.heading}
        </h2>
        {current && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              current.source === "ai" ? "bg-violet-100 text-violet-900" : "bg-stone-200 text-stone-900"
            }`}
          >
            {current.source === "ai" ? p.ai : p.rules}
          </span>
        )}
      </div>

      {!current ? (
        <div className="mt-4 space-y-3" aria-live="polite">
          <span className="sr-only">{p.writing}</span>
          <div className="h-7 w-4/5 animate-pulse rounded bg-loo-100" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-loo-100" style={{ width: `${90 - i * 12}%` }} />
          ))}
        </div>
      ) : (
        <div aria-live="polite">
          <p className="mt-3 rounded-2xl bg-gradient-to-r from-loo-700 to-red-700 px-4 py-3 text-xl font-extrabold leading-snug text-white">
            {current.plan.headline}
          </p>
          <ReadAloud
            parts={[
              current.plan.headline,
              p.work,
              ...current.plan.workPlan,
              p.water,
              ...current.plan.waterAndBreaks,
              p.warning,
              ...current.plan.warningSigns,
              current.plan.emergency,
            ]}
          />
          <PlanList icon="🕒" title={p.work} items={current.plan.workPlan} />
          <PlanList icon="💧" title={p.water} items={current.plan.waterAndBreaks} />
          <PlanList icon="⚠️" title={p.warning} items={current.plan.warningSigns} tone="warn" />
          <p className="mt-4 rounded-2xl bg-red-50 p-3 text-base font-bold text-red-950 ring-2 ring-red-200">
            <span aria-hidden="true">🚑 </span>
            {current.plan.emergency}
          </p>
          <ShareButton text={current.plan.shareText} replay={request.replay} />
          {current.source === "fallback" && (
            <button
              type="button"
              onClick={retry}
              className="mt-3 min-h-11 rounded-lg border-2 border-violet-700 px-4 text-base font-bold text-violet-900 hover:bg-violet-50"
            >
              <span aria-hidden="true">✨ </span>
              {p.retry}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** One titled list of plan bullets; "warn" tints it yellow for the warning signs. */
function PlanList({ icon, title, items, tone }: { icon: string; title: string; items: readonly string[]; tone?: "warn" }) {
  return (
    <div className="mt-4">
      <h3 className="flex items-center gap-2 text-lg font-extrabold">
        <span aria-hidden="true">{icon}</span>
        {title}
      </h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li
            key={item}
            className={`flex gap-2 rounded-xl px-3 py-2 text-base leading-snug ${
              tone === "warn" ? "bg-yellow-50 text-yellow-950 ring-1 ring-yellow-200" : "bg-loo-50 text-ink ring-1 ring-loo-100"
            }`}
          >
            <span aria-hidden="true" className="font-black text-loo-700">
              •
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
