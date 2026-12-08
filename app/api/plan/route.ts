import { AiUnavailableError, generateAiPlan } from "@/lib/ai";
import { fallbackPlan } from "@/lib/fallbackPlan";
import { MAX_BODY_BYTES, parsePlanRequest, type PlanResponse } from "@/lib/plan";

const AI_TIMEOUT_MS = 12_000;

// Light abuse guard: per-IP request budget and a small result cache (per server instance).
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 30;
const hits = new Map<string, number[]>();
const CACHE_MS = 30 * 60_000;
const CACHE_MAX_ENTRIES = 200;
const MAX_TRACKED_IPS = 5_000;
const cache = new Map<string, { at: number; value: PlanResponse }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  // Bound memory: forgetting everyone at once is fine for a soft limit.
  if (hits.size > MAX_TRACKED_IPS) hits.clear();
  return recent.length > RATE_MAX;
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return json({ error: "Request too large" }, 413);
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: "Expected JSON" }, 415);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: "Request too large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const req = parsePlanRequest(body);
  if (!req) return json({ error: "Invalid request" }, 400);

  const key = JSON.stringify(req);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return json(hit.value);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  // Over the budget: still answer, but with the rule-based plan (no AI quota used).
  if (rateLimited(ip)) return json({ plan: fallbackPlan(req), source: "fallback" } satisfies PlanResponse);

  let result: PlanResponse;
  try {
    result = { plan: await generateAiPlan(req, AI_TIMEOUT_MS), source: "ai" };
  } catch (err) {
    if (!(err instanceof AiUnavailableError)) console.error("AI plan failed unexpectedly");
    else if (err.message !== "no key") console.warn(`AI plan unavailable (${err.message}); using fallback`);
    result = { plan: fallbackPlan(req), source: "fallback" };
  }
  if (result.source === "ai") {
    cache.set(key, { at: Date.now(), value: result });
    if (cache.size > CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
  }
  return json(result);
}
