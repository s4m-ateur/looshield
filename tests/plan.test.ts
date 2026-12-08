// Tests for the safety-plan request/response validation and the rule-based fallback plan.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { clip, MAX_SHARE_CHARS, parsePlanRequest, parseSafetyPlan, summariseForPrompt, type PlanRequest } from "../lib/plan.ts";
import { EMERGENCY_LINE, fallbackPlan } from "../lib/fallbackPlan.ts";
import { AiUnavailableError, buildPrompt, generateAiPlan } from "../lib/ai.ts";

const heatwaveDay = {
  label: "Sun, 26 May",
  safeWindows: [[5, 7]],
  danger: [[7, 10], [18, 20]],
  extreme: [[10, 18]],
  peakFeelsLike: 44,
  peakHour: 13,
};

const validBody = { city: "Delhi", jobId: "construction", lang: "en", replay: true, days: [heatwaveDay] };

test("parsePlanRequest accepts a valid body and cleans the text fields", () => {
  const req = parsePlanRequest({ ...validBody, city: "  Delhi <script>  " });
  assert.ok(req);
  assert.equal(req.city, "Delhi script");
  assert.deepEqual(req.days[0].extreme, [[10, 18]]);
});

test("parsePlanRequest rejects bad bodies", () => {
  const bad: unknown[] = [
    null,
    "text",
    { ...validBody, jobId: "pilot" },
    { ...validBody, lang: "fr" },
    { ...validBody, replay: "yes" },
    { ...validBody, days: [] },
    { ...validBody, days: Array(5).fill(heatwaveDay) },
    { ...validBody, days: [{ ...heatwaveDay, safeWindows: [[7, 5]] }] },
    { ...validBody, days: [{ ...heatwaveDay, safeWindows: [[5, 25]] }] },
    { ...validBody, days: [{ ...heatwaveDay, peakFeelsLike: 999 }] },
    { ...validBody, days: [{ ...heatwaveDay, peakHour: 24 }] },
    { ...validBody, city: "" },
  ];
  for (const b of bad) assert.equal(parsePlanRequest(b), null, JSON.stringify(b));
});

test("summariseForPrompt gives the compact summary from CLAUDE.md, not raw JSON", () => {
  assert.equal(
    summariseForPrompt(parsePlanRequest(validBody)!.days),
    "Sun, 26 May: Extreme 10 AM–6 PM; Danger 7–10 AM, 6–8 PM; Safe windows 5–7 AM; peak feels-like 44°C at 1 PM",
  );
});

const goodPlan = {
  headline: "Extreme heat today",
  workPlan: ["Work 5–7 AM.", "Stop 10 AM–6 PM.", "Rest in shade."],
  waterAndBreaks: ["Drink water every 20 minutes.", "Rest every hour."],
  warningSigns: ["Dizziness", "Cramps", "Confusion: get medical help."],
  emergency: "Call 112 or 108.",
  shareText: "LooShield: work 5–7 AM only.",
};

test("parseSafetyPlan accepts good JSON (as text or object, with or without code fences)", () => {
  assert.ok(parseSafetyPlan(goodPlan, "en", "x"));
  assert.ok(parseSafetyPlan(JSON.stringify(goodPlan), "en", "x"));
  assert.ok(parseSafetyPlan("```json\n" + JSON.stringify(goodPlan) + "\n```", "en", "x"));
});

test("parseSafetyPlan rejects invalid plans", () => {
  assert.equal(parseSafetyPlan("not json", "en", "x"), null);
  assert.equal(parseSafetyPlan({ ...goodPlan, workPlan: [] }, "en", "x"), null);
  assert.equal(parseSafetyPlan({ ...goodPlan, headline: "" }, "en", "x"), null);
  assert.equal(parseSafetyPlan({ ...goodPlan, warningSigns: "dizzy" }, "en", "x"), null);
  // Hindi requested but the model answered in English.
  assert.equal(parseSafetyPlan(goodPlan, "hi", "x"), null);
});

test("parseSafetyPlan fixes an emergency line without 112/108 and caps the share text", () => {
  const plan = parseSafetyPlan({ ...goodPlan, emergency: "See a doctor.", shareText: "word ".repeat(300) }, "en", "Call 112 or 108");
  assert.ok(plan);
  assert.equal(plan.emergency, "Call 112 or 108");
  assert.ok(plan.shareText.length <= MAX_SHARE_CHARS);
  assert.equal(clip("short", 10), "short");
});

test("fallback plan (English) uses the computed windows and always includes emergency numbers", () => {
  const plan = fallbackPlan(parsePlanRequest(validBody)!);
  assert.match(plan.headline, /extreme heat/i);
  assert.match(plan.headline, /10 AM–6 PM/);
  assert.ok(plan.workPlan.some((l) => l.includes("5–7 AM")));
  assert.ok(plan.workPlan.length >= 3 && plan.workPlan.length <= 5);
  assert.match(plan.emergency, /112/);
  assert.match(plan.emergency, /108/);
  assert.ok(plan.warningSigns.some((l) => /heat stroke/i.test(l) && /medical help/i.test(l)));
  assert.ok(plan.shareText.length <= MAX_SHARE_CHARS);
  // The fallback passes the same validation as an AI plan.
  assert.ok(parseSafetyPlan(plan, "en", EMERGENCY_LINE.en));
});

test("fallback plan (Hindi) is in Devanagari and passes validation", () => {
  const plan = fallbackPlan(parsePlanRequest({ ...validBody, lang: "hi", days: [{ ...heatwaveDay, label: "रवि, 26 मई" }] })!);
  assert.match(plan.headline, /[ऀ-ॿ]/);
  assert.match(plan.headline, /सुबह 10 बजे – शाम 6 बजे/);
  assert.match(plan.emergency, /112/);
  assert.ok(parseSafetyPlan(plan, "hi", EMERGENCY_LINE.hi));
});

test("fallback plan for a safe day says the risk is low and handles no danger hours", () => {
  const req = parsePlanRequest({
    ...validBody,
    jobId: "delivery",
    replay: false,
    days: [{ label: "Today", safeWindows: [[5, 20]], danger: [], extreme: [], peakFeelsLike: 22, peakHour: 14 }],
  }) as PlanRequest;
  const plan = fallbackPlan(req);
  assert.match(plan.headline, /low/);
  assert.ok(plan.workPlan.some((l) => l.includes("5 AM–8 PM")));
});

test("the prompt asks for Devanagari Hindi and carries the safety rules' inputs", () => {
  const prompt = buildPrompt(parsePlanRequest({ ...validBody, lang: "hi" })!);
  assert.match(prompt, /Devanagari/);
  assert.match(prompt, /construction worker/);
  assert.match(prompt, /Extreme 10 AM–6 PM/);
});

const savedKey = process.env.GEMINI_API_KEY;
afterEach(() => {
  if (savedKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = savedKey;
});

test("with no API key the AI call refuses at once (the route then uses the fallback)", async () => {
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(generateAiPlan(parsePlanRequest(validBody)!, 1_000), AiUnavailableError);
});
