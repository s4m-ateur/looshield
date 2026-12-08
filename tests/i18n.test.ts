import { test } from "node:test";
import assert from "node:assert/strict";
import { STRINGS } from "../lib/i18n.ts";
import { buildShareMessage, whatsappUrl } from "../lib/share.ts";
import { MAX_SHARE_CHARS } from "../lib/plan.ts";

/** Flattened key paths of an object (functions count as leaves). */
function keys(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

test("English and Hindi have the same UI strings", () => {
  const en = keys(STRINGS.en).filter((k) => !k.startsWith("cityName"));
  const hi = keys(STRINGS.hi).filter((k) => !k.startsWith("cityName"));
  assert.deepEqual(hi.sort(), en.sort());
});

test("Hindi labels are written in Devanagari", () => {
  const hi = STRINGS.hi;
  for (const s of [hi.day.heading, hi.plan.heading, hi.plan.share, hi.risk.label[3], hi.summary.noSafe]) {
    assert.match(s, /[\u0900-\u097F]/, s);
  }
  assert.match(hi.summary.rightNow("दोपहर 2 बजे"), /अभी/);
});

test("whatsappUrl encodes the whole message", () => {
  const url = whatsappUrl("Work 6–10 AM & rest\nhttps://looshield.vercel.app");
  assert.ok(url.startsWith("https://wa.me/?text="));
  assert.equal(decodeURIComponent(url.slice(20)), "Work 6–10 AM & rest\nhttps://looshield.vercel.app");
  assert.ok(!url.slice(20).includes("&"), "the & must be encoded");
});

const site = "https://looshield.vercel.app";

test("share message: summary + link, emergency line added only when missing", () => {
  const withNumbers = buildShareMessage({ shareText: "Work 6–10 AM. Call 112 / 108.", site, emergency: "EMERGENCY" });
  assert.equal(withNumbers, `Work 6–10 AM. Call 112 / 108.\n${site}`);
  const without = buildShareMessage({ shareText: "Work 6–10 AM.", site, emergency: STRINGS.hi.plan.shareEmergency });
  assert.ok(without.includes("112") && without.includes("108"));
  assert.ok(without.endsWith(site));
});

test("share message: replay note first, always under the length limit", () => {
  const long = "बहुत गर्मी है। ".repeat(80);
  const msg = buildShareMessage({ shareText: long, site, replayNote: STRINGS.hi.plan.shareReplay, emergency: STRINGS.hi.plan.shareEmergency });
  assert.ok(msg.length <= MAX_SHARE_CHARS, `length ${msg.length}`);
  assert.ok(msg.startsWith(STRINGS.hi.plan.shareReplay));
  assert.match(msg, /मई 2024/);
  assert.ok(msg.includes("112") && msg.endsWith(site));
  assert.match(STRINGS.en.plan.shareReplay, /May 2024/);
});

test("Hindi risk labels match the spec", () => {
  assert.deepEqual(Object.values(STRINGS.hi.risk.label), ["सुरक्षित", "सावधान", "खतरा", "अत्यधिक खतरा"]);
});