"use client";

import { useLang } from "@/components/LangProvider";

const ICONS = ["🌤️", "🧮", "🕒"];

/** Short "why this matters / how it works" card: the problem statement, in plain words. */
export default function WhyLooShield() {
  const { t } = useLang();
  const w = t.why;
  return (
    <section aria-labelledby="why-heading" className="card">
      <h2 id="why-heading" className="flex items-center gap-2 text-xl font-extrabold">
        <span aria-hidden="true">🌍</span>
        {w.heading}
      </h2>
      <p className="mt-2 text-base leading-relaxed text-stone-800">
        {w.body[0]}
        <strong>{w.body[1]}</strong>
        {w.body[2]}
        <strong>{w.body[3]}</strong>
        {w.body[4]}
      </p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {w.steps.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-loo-50 p-3 ring-1 ring-loo-100">
            <p className="flex items-center gap-2 text-base font-extrabold">
              <span aria-hidden="true" className="text-2xl">
                {ICONS[i]}
              </span>
              <span>
                <span className="sr-only">{i + 1}. </span>
                {s.title}
              </span>
            </p>
            <p className="mt-1 text-sm font-medium text-stone-800">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
