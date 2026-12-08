import type { RiskLevel } from "@/lib/heat";

/**
 * Visual style per risk level. Colour is never the only signal: every level also has an
 * icon here and a word in lib/i18n.ts (t.risk.label).
 */
export const RISK_STYLE: Record<
  RiskLevel,
  {
    icon: string;
    /** Solid fill for bars and swatches. */
    bg: string;
    /** Text colour that reads on `bg`. */
    text: string;
    /** Big status-block background (gradient) with readable text. */
    hero: string;
    /** Light tinted panel. */
    soft: string;
    ring: string;
  }
> = {
  0: {
    icon: "✅",
    bg: "bg-risk-safe",
    text: "text-white",
    hero: "bg-gradient-to-br from-green-700 to-emerald-800 text-white",
    soft: "bg-green-50 text-green-950",
    ring: "ring-green-300",
  },
  1: {
    icon: "⚠️",
    bg: "bg-risk-caution",
    text: "text-ink",
    hero: "bg-gradient-to-br from-yellow-300 to-amber-400 text-ink",
    soft: "bg-yellow-50 text-yellow-950",
    ring: "ring-yellow-300",
  },
  2: {
    icon: "🔥",
    bg: "bg-risk-danger",
    text: "text-white",
    hero: "bg-gradient-to-br from-red-600 to-red-800 text-white",
    soft: "bg-red-50 text-red-950",
    ring: "ring-red-300",
  },
  3: {
    icon: "🚫",
    bg: "bg-risk-extreme",
    text: "text-white",
    hero: "bg-gradient-to-br from-zinc-800 via-zinc-900 to-red-950 text-white",
    soft: "bg-zinc-100 text-zinc-950",
    ring: "ring-zinc-400",
  },
};
