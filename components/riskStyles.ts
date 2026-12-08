import type { RiskLevel } from "@/lib/heat";

/** Colour is never the only signal: every level also has an icon and a word. */
export const RISK_STYLE: Record<
  RiskLevel,
  { label: string; icon: string; bg: string; text: string; soft: string; ring: string; advice: string }
> = {
  0: {
    label: "Safe",
    icon: "✅",
    bg: "bg-risk-safe",
    text: "text-white",
    soft: "bg-green-50 text-green-900",
    ring: "ring-green-300",
    advice: "Normal work with regular water breaks.",
  },
  1: {
    label: "Caution",
    icon: "⚠️",
    bg: "bg-risk-caution",
    text: "text-ink",
    soft: "bg-yellow-50 text-yellow-950",
    ring: "ring-yellow-300",
    advice: "Work, but drink water often and rest in shade.",
  },
  2: {
    label: "Danger",
    icon: "🔥",
    bg: "bg-risk-danger",
    text: "text-white",
    soft: "bg-red-50 text-red-900",
    ring: "ring-red-300",
    advice: "Avoid heavy work. Long breaks in shade.",
  },
  3: {
    label: "Extreme",
    icon: "🚫",
    bg: "bg-risk-extreme",
    text: "text-white",
    soft: "bg-zinc-100 text-zinc-950",
    ring: "ring-zinc-400",
    advice: "Stop outdoor work if you can. Heat stroke risk.",
  },
};
