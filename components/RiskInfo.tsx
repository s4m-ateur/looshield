import { FEELS_LIKE_THRESHOLDS as F, WET_BULB_THRESHOLDS as W } from "@/lib/heat";

export default function RiskInfo() {
  return (
    <details className="group rounded-3xl bg-white shadow-lg shadow-loo-800/10 ring-1 ring-loo-100">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-lg font-bold">
        <span>
          <span aria-hidden="true">ℹ️ </span>How we calculate risk
        </span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3 px-4 pb-4 text-base leading-relaxed text-stone-800">
        <p>
          This is a <strong>simplified heuristic</strong> for guidance, not a medical or official safety standard.
        </p>
        <p>
          For every hour we look at two things and take the <strong>worse</strong> one:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Feels-like temperature</strong>: Safe below {F.caution}°C, Caution {F.caution}–{F.danger}°C, Danger{" "}
            {F.danger}–{F.extreme}°C, Extreme {F.extreme}°C and above.
          </li>
          <li>
            <strong>Wet-bulb temperature</strong> (heat + humidity; when it is high, sweat stops cooling you): Safe below{" "}
            {W.caution}°C, Caution {W.caution}–{W.danger}°C, Danger {W.danger}–{W.extreme}°C, Extreme {W.extreme}°C and
            above. Calculated with the Stull (2011) formula.
          </li>
        </ul>
        <p>
          <strong>Heavy work</strong> (construction, farming) makes the body hotter, so any hour that isn&apos;t Safe is
          moved up one level.
        </p>
        <p>
          A <strong>safe work window</strong> is 2 or more hours in a row, between 5 AM and 8 PM, at Safe or Caution.
        </p>
      </div>
    </details>
  );
}
