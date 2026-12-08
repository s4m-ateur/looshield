"use client";

import { useLang } from "@/components/LangProvider";
import { FUTURE_OFFSETS, MAX_FUTURE_OFFSET } from "@/lib/heat";

type Props = {
  offset: number;
  onChange: (offsetC: number) => void;
  /** Safe working hours on the summary day, with no offset and with the chosen offset. */
  hoursNow: number;
  hoursFuture: number;
  /** "today" / "on Sun, 26 May", already translated. */
  dayPhrase: string;
};

/** Formats 0.5 → "0.5", 2 → "2". */
export const offsetLabel = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

/** "+°C future" slider: shows how warming shrinks safe working hours. */
export default function FutureSlider({ offset, onChange, hoursNow, hoursFuture, dayPhrase }: Props) {
  const { t } = useLang();
  const f = t.future;
  const x = offsetLabel(offset);

  return (
    <section aria-labelledby="future-heading" className="card">
      <h2 id="future-heading" className="flex items-center gap-2 text-xl font-extrabold">
        <span aria-hidden="true">🌍</span>
        {f.heading}
      </h2>
      <p className="mt-1 text-base text-stone-700">{f.intro}</p>

      <div className="mt-4 flex items-center gap-3">
        <label htmlFor="future-offset" className="sr-only">
          {f.heading}
        </label>
        <input
          id="future-offset"
          type="range"
          min={0}
          max={MAX_FUTURE_OFFSET}
          step={0.5}
          value={offset}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={`+${x}°C, ${f.valueText(x)}`}
          className="future-range h-11 flex-1 cursor-pointer"
        />
        <output
          htmlFor="future-offset"
          className={`min-w-20 rounded-xl px-3 py-2 text-center text-xl font-black ${
            offset > 0 ? "bg-red-700 text-white" : "bg-loo-100 text-ink"
          }`}
        >
          +{x}°C
        </output>
      </div>
      <div aria-hidden="true" className="mt-1 flex justify-between px-1 text-sm font-bold text-stone-600">
        {FUTURE_OFFSETS.map((o) => (
          <span key={o}>+{offsetLabel(o)}</span>
        ))}
      </div>

      <p aria-live="polite" className="mt-3 rounded-2xl bg-loo-50 p-3 text-lg font-bold leading-snug text-ink ring-1 ring-loo-200">
        {offset === 0
          ? f.hint
          : hoursFuture < hoursNow
            ? f.drop(x, dayPhrase, hoursNow, hoursFuture)
            : f.same(x, dayPhrase, hoursNow)}
      </p>
      {offset > 0 && <p className="mt-2 text-sm font-medium text-stone-700">{f.planNote}</p>}
    </section>
  );
}
