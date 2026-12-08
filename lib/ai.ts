// Server-only: calls Google Gemini over its REST API (no SDK, no extra packages).
// Never import this from a client component: it reads GEMINI_API_KEY.
// To swap providers, replace generatePlanText() and keep the same signature.
import { EMERGENCY_LINE } from "./fallbackPlan.ts";
import { isRecord } from "./guards.ts";
import { parseSafetyPlan, summariseForPrompt, type PlanRequest, type SafetyPlan } from "./plan.ts";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
/** Fast, free-tier Flash-Lite model; override with AI_MODEL. */
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MODEL_RE = /^[a-z0-9][a-z0-9.\-]{1,62}$/;
/** A reply that isn't valid plan JSON gets one more try. */
const MAX_JSON_ATTEMPTS = 2;
/** Pause before the single retry after Gemini says it is overloaded (503) or rate-limited (429). */
const OVERLOAD_RETRY_DELAY_MS = 600;

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiUnavailableError";
  }
}

const JOB_NAMES: Record<PlanRequest["jobId"], string> = {
  delivery: "delivery rider (moderate work, mostly on a two-wheeler)",
  construction: "construction worker (heavy physical work)",
  farm: "farmer / farm labourer (heavy physical work)",
  vendor: "street vendor or outdoor guard (light work, standing outdoors)",
};

const SYSTEM_PROMPT = `You write short heat-safety plans for outdoor workers in India.
Rules:
- Use simple words and short sentences. Be respectful and practical. No jargon.
- Be brief: every bullet is one sentence of at most 15 words.
- Use only the times given in the risk summary. Do not invent temperatures or times.
- Match the tone to the risk: if the day is Safe, say so plainly and do not exaggerate.
- Never give medicine names or doses.
- Always tell people to seek medical help at once for heat-stroke signs: confusion, fainting, no sweating, very hot body.
- The emergency line must include 112 (national emergency) and 108 (ambulance).
- Reply only with JSON matching the schema.`;

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string", description: "One short line, under 100 characters." },
    workPlan: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 4, description: "When to work and when to stop, with specific times. One short sentence each." },
    waterAndBreaks: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 3 },
    warningSigns: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
    emergency: { type: "string", description: "One line including 112 and 108." },
    shareText: {
      type: "string",
      description:
        "WhatsApp-ready summary under 300 characters: the city, today's safe work times, 2-3 key tips, and 112 / 108 for emergencies.",
    },
  },
  required: ["headline", "workPlan", "waterAndBreaks", "warningSigns", "emergency", "shareText"],
};

/** The user message: who, where, which language and the compact risk summary. */
export function buildPrompt(req: PlanRequest): string {
  const language =
    req.lang === "hi"
      ? "Hindi, in Devanagari script, plain everyday Hindi (not formal or Sanskritised). Keep times as written (e.g. 6–10 AM may be written as सुबह 6–10 बजे)."
      : "English";
  return [
    `City: ${req.city}`,
    `Worker: ${JOB_NAMES[req.jobId]}`,
    `Language: ${language}`,
    req.replay ? "Note: this is a replay of a real past heatwave (Delhi, May 2024), used as a demo." : "",
    "Heat-risk summary (hours are local time; Safe windows are 2+ hours at Safe/Caution between 5 AM and 8 PM):",
    summariseForPrompt(req.days),
    "Write the plan: when to work, a water and break schedule, what to wear, warning signs of heat exhaustion and heat stroke, and what to do in an emergency.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The answer text from a generateContent reply (skipping "thought" parts). Throws when blocked or empty. */
export function replyText(data: unknown): string {
  if (!isRecord(data) || (isRecord(data.promptFeedback) && data.promptFeedback.blockReason)) {
    throw new AiUnavailableError("blocked");
  }
  const candidate = Array.isArray(data.candidates) && isRecord(data.candidates[0]) ? data.candidates[0] : null;
  const content = candidate && isRecord(candidate.content) ? candidate.content : null;
  const parts: unknown[] = content && Array.isArray(content.parts) ? content.parts : [];
  const text = parts
    .flatMap((part) => (isRecord(part) && !part.thought && typeof part.text === "string" ? [part.text] : []))
    .join("");
  if (!text) {
    const reason = candidate && typeof candidate.finishReason === "string" ? candidate.finishReason : "no candidates";
    throw new AiUnavailableError(`empty (${reason})`);
  }
  return text;
}

const isHttpError = (err: unknown, ...codes: number[]): boolean =>
  err instanceof AiUnavailableError && codes.some((code) => err.message === `http ${code}`);

/** One Gemini call. Returns the raw text of the reply. Throws AiUnavailableError on any failure. */
async function generatePlanText(prompt: string, apiKey: string, model: string, signal: AbortSignal): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: PLAN_SCHEMA,
          maxOutputTokens: 1_500,
          // Short, structured answer: keep model "thinking" to the minimum for speed.
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
      }),
      signal,
      cache: "no-store",
    });
  } catch {
    throw new AiUnavailableError(signal.aborted ? "timeout" : "network");
  }
  if (!res.ok) throw new AiUnavailableError(`http ${res.status}`);
  const data: unknown = await res.json().catch(() => null);
  return replyText(data);
}

/**
 * Ask Gemini for a plan, validating the JSON and retrying once if it is invalid.
 * Throws AiUnavailableError when there is no key, on timeout, or when both attempts fail.
 */
export async function generateAiPlan(req: PlanRequest, timeoutMs: number): Promise<SafetyPlan> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new AiUnavailableError("no key");
  const configured = process.env.AI_MODEL?.trim();
  let model = configured && MODEL_RE.test(configured) ? configured : DEFAULT_MODEL;

  const signal = AbortSignal.timeout(timeoutMs);
  const prompt = buildPrompt(req);
  let overloadRetried = false;
  let jsonAttempts = 0;
  // All retries share the one timeout signal, so the whole call never exceeds timeoutMs.
  while (jsonAttempts < MAX_JSON_ATTEMPTS) {
    let text: string;
    try {
      text = await generatePlanText(prompt, apiKey, model, signal);
    } catch (err) {
      // A retired or mistyped AI_MODEL returns 404: switch to the default model once.
      if (isHttpError(err, 404) && model !== DEFAULT_MODEL) {
        console.warn(`AI_MODEL "${model}" is not available; using ${DEFAULT_MODEL}`);
        model = DEFAULT_MODEL;
        continue;
      }
      // Gemini briefly overloaded or rate-limited: try once more within the same time budget.
      if (isHttpError(err, 503, 429) && !overloadRetried) {
        overloadRetried = true;
        await new Promise((resolve) => setTimeout(resolve, OVERLOAD_RETRY_DELAY_MS));
        continue;
      }
      throw err;
    }
    jsonAttempts++;
    const plan = parseSafetyPlan(text, req.lang, EMERGENCY_LINE[req.lang]);
    if (plan) return plan;
  }
  throw new AiUnavailableError("invalid JSON twice");
}
