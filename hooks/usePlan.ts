"use client";

import { useEffect, useState } from "react";
import { fallbackPlan } from "@/lib/fallbackPlan";
import { isPlanResponse, type PlanRequest, type PlanResponse } from "@/lib/plan";

/** Wait this long before asking, so quick job / language switches don't each fire a request. */
const DEBOUNCE_MS = 250;

/** Answers already received on this page, keyed by the request JSON. */
const clientCache = new Map<string, PlanResponse>();

/** Fetch the plan from our own API route; on any failure, build the rule-based plan in the browser. */
async function fetchPlan(req: PlanRequest, signal: AbortSignal): Promise<PlanResponse> {
  try {
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    const data: unknown = await res.json();
    if (!isPlanResponse(data)) throw new Error("bad reply");
    return data;
  } catch (err) {
    if (signal.aborted) throw err;
    return { plan: fallbackPlan(req), source: "fallback" };
  }
}

/**
 * The safety plan for a request: null while loading, then the AI or rule-based plan.
 * `retry` drops the cached answer and asks again (used when the rule-based plan was shown).
 */
export function usePlan(request: PlanRequest): { plan: PlanResponse | null; retry: () => void } {
  // The request object is rebuilt on every render; its JSON is the stable identity.
  const key = JSON.stringify(request);
  const [result, setResult] = useState<{ key: string; value: PlanResponse } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (clientCache.has(key)) return;
    const controller = new AbortController();
    // Rebuild the request from its JSON so this effect depends only on the content (`key`).
    const req = JSON.parse(key) as PlanRequest;
    const timer = setTimeout(() => {
      fetchPlan(req, controller.signal)
        .then((value) => {
          clientCache.set(key, value);
          if (!controller.signal.aborted) setResult({ key, value });
        })
        .catch(() => {
          /* aborted: a newer request is on its way */
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt]);

  function retry(): void {
    clientCache.delete(key);
    setResult(null);
    setAttempt((a) => a + 1);
  }

  return { plan: clientCache.get(key) ?? (result?.key === key ? result.value : null), retry };
}
