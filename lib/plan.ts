// Safety-plan types plus the runtime checks shared by the browser, the API route and the tests.
// Imports use explicit .ts paths so Node's type stripping can run the tests without a build step.
import { formatHour, formatRange, type Lang } from "./format.ts";

export type { Lang };

export const JOB_IDS = ["delivery", "construction", "farm", "vendor"] as const;
export type PlanJobId = (typeof JOB_IDS)[number];

/** [startHour, endHour) pairs, e.g. [6, 10] means 6–10 AM. */
export type HourSpan = [number, number];

/** One day of the risk forecast, as compact numbers (never raw weather JSON). */
export type PlanDay = {
  /** Short label already in the right language, e.g. "Today", "आज", "Sun, 26 May". */
  label: string;
  safeWindows: HourSpan[];
  danger: HourSpan[];
  extreme: HourSpan[];
  peakFeelsLike: number;
  peakHour: number;
};

export type PlanRequest = {
  city: string;
  jobId: PlanJobId;
  lang: Lang;
  /** True when this is the historical heatwave replay rather than a live forecast. */
  replay: boolean;
  days: PlanDay[];
};

export type SafetyPlan = {
  headline: string;
  workPlan: string[];
  waterAndBreaks: string[];
  warningSigns: string[];
  emergency: string;
  shareText: string;
};

export type PlanResponse = {
  plan: SafetyPlan;
  /** "ai" when Gemini wrote it, "fallback" when it came from the rule-based templates. */
  source: "ai" | "fallback";
};

export const MAX_DAYS = 4;
export const MAX_SHARE_CHARS = 500;
export const MAX_BODY_BYTES = 8_000;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Strip control characters and angle brackets, collapse spaces, cap the length. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function parseSpans(v: unknown): HourSpan[] | null {
  if (!Array.isArray(v) || v.length > 12) return null;
  const out: HourSpan[] = [];
  for (const s of v) {
    if (!Array.isArray(s) || s.length !== 2 || !isInt(s[0], 0, 23) || !isInt(s[1], 1, 24) || s[1] <= s[0]) return null;
    out.push([s[0], s[1]]);
  }
  return out;
}

/** Validate an untrusted /api/plan request body. Returns null when anything is off. */
export function parsePlanRequest(body: unknown): PlanRequest | null {
  if (!isRecord(body)) return null;
  const city = cleanText(body.city, 80);
  const jobId = body.jobId;
  const lang = body.lang;
  if (!city || !JOB_IDS.includes(jobId as PlanJobId) || (lang !== "en" && lang !== "hi")) return null;
  if (typeof body.replay !== "boolean") return null;
  if (!Array.isArray(body.days) || body.days.length === 0 || body.days.length > MAX_DAYS) return null;
  const days: PlanDay[] = [];
  for (const d of body.days) {
    if (!isRecord(d)) return null;
    const label = cleanText(d.label, 30);
    const safeWindows = parseSpans(d.safeWindows);
    const danger = parseSpans(d.danger);
    const extreme = parseSpans(d.extreme);
    const peak = d.peakFeelsLike;
    if (!label || !safeWindows || !danger || !extreme) return null;
    if (typeof peak !== "number" || !Number.isFinite(peak) || peak < -50 || peak > 70) return null;
    if (!isInt(d.peakHour, 0, 23)) return null;
    days.push({ label, safeWindows, danger, extreme, peakFeelsLike: Math.round(peak), peakHour: d.peakHour });
  }
  return { city, jobId: jobId as PlanJobId, lang, replay: body.replay, days };
}

const spans = (s: HourSpan[], lang: Lang) => s.map(([a, b]) => formatRange(a, b, lang)).join(", ");

/**
 * Compact, model-friendly summary, e.g.
 * "Today: Extreme 12–4 PM; Danger 10 AM–12 PM, 4–6 PM; Safe windows 6–10 AM; peak feels-like 49°C at 2 PM".
 */
export function summariseForPrompt(days: PlanDay[]): string {
  return days
    .map((d) => {
      const parts: string[] = [];
      if (d.extreme.length) parts.push(`Extreme ${spans(d.extreme, "en")}`);
      if (d.danger.length) parts.push(`Danger ${spans(d.danger, "en")}`);
      parts.push(d.safeWindows.length ? `Safe windows ${spans(d.safeWindows, "en")}` : "No safe 2-hour window between 5 AM and 8 PM");
      parts.push(`peak feels-like ${d.peakFeelsLike}°C at ${formatHour(d.peakHour)}`);
      return `${d.label}: ${parts.join("; ")}`;
    })
    .join("\n");
}

const DEVANAGARI = /[ऀ-ॿ]/;

function cleanList(v: unknown, min: number, max: number): string[] | null {
  if (!Array.isArray(v)) return null;
  const items = v.map((x) => cleanText(x, 220)).filter(Boolean);
  if (items.length < min) return null;
  return items.slice(0, max);
}

/** Cut text to `max` characters, at a word boundary when possible. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${space > max * 0.6 ? cut.slice(0, space) : cut}…`;
}

/**
 * Validate a plan from the model (or anywhere untrusted). Returns a cleaned plan or null.
 * `emergencyFallback` replaces an emergency line that forgets the 112 / 108 numbers.
 */
export function parseSafetyPlan(raw: unknown, lang: Lang, emergencyFallback: string): SafetyPlan | null {
  let v = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch {
      return null;
    }
  }
  if (!isRecord(v)) return null;
  const headline = cleanText(v.headline, 160);
  const workPlan = cleanList(v.workPlan, 2, 5);
  const waterAndBreaks = cleanList(v.waterAndBreaks, 1, 3);
  const warningSigns = cleanList(v.warningSigns, 2, 4);
  let emergency = cleanText(v.emergency, 240);
  const shareText = clip(cleanText(v.shareText, 1_000), MAX_SHARE_CHARS);
  if (!headline || !workPlan || !waterAndBreaks || !warningSigns || !shareText) return null;
  if (lang === "hi" && !DEVANAGARI.test(headline + workPlan.join(""))) return null;
  if (!emergency.includes("112") || !emergency.includes("108")) emergency = emergencyFallback;
  return { headline, workPlan, waterAndBreaks, warningSigns, emergency, shareText };
}
