import { test } from "node:test";
import assert from "node:assert/strict";
import { STRINGS } from "../lib/i18n.ts";
import { whatsappUrl } from "../lib/share.ts";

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

test("whatsappUrl pre-fills an encoded message with the site link", () => {
  const url = whatsappUrl("Work 6–10 AM & rest at noon ", "https://looshield.vercel.app");
  assert.ok(url.startsWith("https://wa.me/?text="));
  const text = decodeURIComponent(url.slice("https://wa.me/?text=".length));
  assert.equal(text, "Work 6–10 AM & rest at noon\n\nhttps://looshield.vercel.app");
  assert.ok(!url.slice(20).includes("&"), "the & must be encoded");
});