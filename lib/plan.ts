// Safety-plan types plus the runtime checks shared by the browser, the API route and the tests.
import { formatHour, formatRange, type Lang } from "./format.ts";
import { isFiniteNumber, isIntInRange, isRecord } from "./guards.ts";

export type { Lang };

export const JOB_IDS = ["delivery", "construction", "farm", "vendor"] as const;
export type PlanJobId = (typeof JOB_IDS)[number];

/** True for one of the known job ids. */
export const isPlanJobId = (v: unknown): v is PlanJobId => JOB_IDS.some((id) => id === v);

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

// Length caps for untrusted text.
const MAX_CITY_CHARS = 80;
const MAX_DAY_LABEL_CHARS = 30;
const MAX_SPANS_PER_LIST = 12;
const MAX_HEADLINE_CHARS = 160;
const MAX_BULLET_CHARS = 220;
const MAX_EMERGENCY_CHARS = 240;
/** Accepted feels-like range, °C: anything outside is a bad request, not weather. */
const PEAK_MIN_C = -50;
const PEAK_MAX_C = 70;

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
  if (!Array.isArray(v) || v.length > MAX_SPANS_PER_LIST) return null;
  const out: HourSpan[] = [];
  for (const s of v) {
    if (!Array.isArray(s) || s.length !== 2 || !isIntInRange(s[0], 0, 23) || !isIntInRange(s[1], 1, 24) || s[1] <= s[0]) return null;
    out.push([s[0], s[1]]);
  }
  return out;
}

/** Validate an untrusted /api/plan request body. Returns null when anything is off. */
export function parsePlanRequest(body: unknown): PlanRequest | null {
  if (!isRecord(body)) return null;
  const city = cleanText(body.city, MAX_CITY_CHARS);
  const { jobId, lang } = body;
  if (!city || !isPlanJobId(jobId) || (lang !== "en" && lang !== "hi")) return null;
  if (typeof body.replay !== "boolean") return null;
  if (!Array.isArray(body.days) || body.days.length === 0 || body.days.length > MAX_DAYS) return null;
  const days: PlanDay[] = [];
  for (const d of body.days) {
    if (!isRecord(d)) return null;
    const label = cleanText(d.label, MAX_DAY_LABEL_CHARS);
    const safeWindows = parseSpans(d.safeWindows);
    const danger = parseSpans(d.danger);
    const extreme = parseSpans(d.extreme);
    const peak = d.peakFeelsLike;
    if (!label || !safeWindows || !danger || !extreme) return null;
    if (!isFiniteNumber(peak) || peak < PEAK_MIN_C || peak > PEAK_MAX_C) return null;
    if (!isIntInRange(d.peakHour, 0, 23)) return null;
    days.push({ label, safeWindows, danger, extreme, peakFeelsLike: Math.round(peak), peakHour: d.peakHour });
  }
  return { city, jobId, lang, replay: body.replay, days };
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
  const items = v.map((x) => cleanText(x, MAX_BULLET_CHARS)).filter(Boolean);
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
  const headline = cleanText(v.headline, MAX_HEADLINE_CHARS);
  const workPlan = cleanList(v.workPlan, 2, 5);
  const waterAndBreaks = cleanList(v.waterAndBreaks, 1, 3);
  const warningSigns = cleanList(v.warningSigns, 2, 4);
  let emergency = cleanText(v.emergency, MAX_EMERGENCY_CHARS);
  const shareText = clip(cleanText(v.shareText, 1_000), MAX_SHARE_CHARS);
  if (!headline || !workPlan || !waterAndBreaks || !warningSigns || !shareText) return null;
  if (lang === "hi" && !DEVANAGARI.test(headline + workPlan.join(""))) return null;
  if (!emergency.includes("112") || !emergency.includes("108")) emergency = emergencyFallback;
  return { headline, workPlan, waterAndBreaks, warningSigns, emergency, shareText };
}

/** Shape check for a /api/plan reply received by the browser. */
export function isPlanResponse(v: unknown): v is PlanResponse {
  if (!isRecord(v) || (v.source !== "ai" && v.source !== "fallback") || !isRecord(v.plan)) return false;
  const p = v.plan;
  const isList = (x: unknown) => Array.isArray(x) && x.every((i) => typeof i === "string");
  return (
    typeof p.headline === "string" &&
    p.headline.length > 0 &&
    isList(p.workPlan) &&
    isList(p.waterAndBreaks) &&
    isList(p.warningSigns) &&
    typeof p.emergency === "string" &&
    typeof p.shareText === "string"
  );
}
