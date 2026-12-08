"use client";

import { useEffect, useRef, useState } from "react";
import { fallbackPlan } from "@/lib/fallbackPlan";
import type { PlanRequest, PlanResponse } from "@/lib/plan";
import { useLang } from "@/components/LangProvider";
import ShareButton from "@/components/ShareButton";
import ReadAloud from "@/components/ReadAloud";

type Props = {
  request: PlanRequest;
};

const clientCache = new Map<string, PlanResponse>();

/** Fetch the plan from our own API route; on any failure, build the rule-based plan in the browser. */
async function loadPlan(req: PlanRequest, signal: AbortSignal): Promise<PlanResponse> {
  try {
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as PlanResponse;
    if (!data?.plan?.headline) throw new Error("bad reply");
    return data;
  } catch (err) {
    if (signal.aborted) throw err;
    return { plan: fallbackPlan(req), source: "fallback" };
  }
}

export default function SafetyPlan({ request }: Props) {
  const { t } = useLang();
  const p = t.plan;
  const key = JSON.stringify(request);
  const [result, setResult] = useState<{ key: string; value: PlanResponse } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (clientCache.has(key)) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    // Small delay so quick job / language switches don't each fire a request.
    const timer = setTimeout(() => {
      loadPlan(JSON.parse(key) as PlanRequest, controller.signal)
        .then((value) => {
          clientCache.set(key, value);
          if (!controller.signal.aborted) setResult({ key, value });
        })
        .catch(() => {
          /* aborted: a newer request is on its way */
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt]);

  function retry() {
    clientCache.delete(key);
    setResult(null);
    setAttempt((a) => a + 1);
  }

  const current = clientCache.get(key) ?? (result?.key === key ? result.value : null);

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

function PlanList({ icon, title, items, tone }: { icon: string; title: string; items: string[]; tone?: "warn" }) {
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
