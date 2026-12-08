// Tests for the /api/plan route handler: input validation and the no-key fallback.
import { afterAll, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import { POST } from "@/app/api/plan/route";

const validBody = {
  city: "Delhi",
  jobId: "construction",
  lang: "en",
  replay: true,
  days: [
    {
      label: "Sun, 26 May",
      safeWindows: [[5, 7]],
      danger: [[7, 10], [18, 20]],
      extreme: [[10, 18]],
      peakFeelsLike: 44,
      peakHour: 13,
    },
  ],
};

function post(body: string, contentType = "application/json") {
  return POST(
    new Request("http://localhost/api/plan", {
      method: "POST",
      headers: { "content-type": contentType, "x-forwarded-for": "203.0.113.7" },
      body,
    }),
  );
}

// Run without a key so the route must answer with the rule-based plan (no network).
const savedKey = process.env.GEMINI_API_KEY;
beforeAll(() => {
  delete process.env.GEMINI_API_KEY;
});
afterAll(() => {
  if (savedKey !== undefined) process.env.GEMINI_API_KEY = savedKey;
});

test("valid request → 200 with the fallback plan (English)", async () => {
  const res = await post(JSON.stringify(validBody));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.source, "fallback");
  assert.match(data.plan.headline, /\S/);
  assert.match(data.plan.emergency, /112/);
  assert.match(data.plan.emergency, /108/);
});

test("valid Hindi request → 200 with a Devanagari fallback plan", async () => {
  const res = await post(JSON.stringify({ ...validBody, lang: "hi" }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.match(data.plan.headline, /[\u0900-\u097F]/);
});

test("invalid fields → 400", async () => {
  const bad = [
    {},
    { ...validBody, jobId: "astronaut" },
    { ...validBody, lang: "fr" },
    { ...validBody, days: [] },
    { ...validBody, city: "" },
    { ...validBody, days: [{ ...validBody.days[0], peakHour: 99 }] },
  ];
  for (const b of bad) {
    const res = await post(JSON.stringify(b));
    assert.equal(res.status, 400, JSON.stringify(b));
    const data = await res.json();
    assert.deepEqual(Object.keys(data), ["error"], "no internal details leak");
  }
});

test("malformed JSON → 400, wrong content type → 415, oversized body → 413", async () => {
  assert.equal((await post("{not json")).status, 400);
  assert.equal((await post(JSON.stringify(validBody), "text/plain")).status, 415);
  assert.equal((await post(JSON.stringify({ ...validBody, city: "x".repeat(20_000) }))).status, 413);
});