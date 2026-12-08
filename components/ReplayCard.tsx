"use client";

import { useLang } from "@/components/LangProvider";
import { formatDate } from "@/lib/format";
import { REPLAY_HEATWAVE } from "@/lib/weather";

type Props = {
  onStart: () => void;
  disabled: boolean;
};

/** Demo card: replay a real past heatwave (it's winter, so live forecasts look safe). */
export default function ReplayCard({ onStart, disabled }: Props) {
  const { t, lang } = useLang();
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-red-950 to-loo-800 p-5 text-white shadow-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-loo-500/40 blur-2xl motion-safe:animate-pulse"
      />
      <p className="relative text-sm font-extrabold uppercase tracking-wider text-yellow-300">{t.replay.kicker}</p>
      <p className="relative mt-1 text-lg font-bold leading-snug">{t.replay.text}</p>
      <button
        type="button"
        onClick={onStart}
        disabled={disabled}
        className="relative mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-300 to-amber-400 px-4 text-xl font-black text-ink shadow-lg transition-transform hover:from-yellow-200 hover:to-amber-300 disabled:opacity-60 motion-safe:active:scale-95"
      >
        <span aria-hidden="true">🔥</span> {t.replay.button}
      </button>
      <p className="relative mt-2 text-sm font-medium text-orange-100">
        {t.replay.note(formatDate(REPLAY_HEATWAVE.startDate, false, lang), formatDate(REPLAY_HEATWAVE.endDate, true, lang))}
      </p>
    </section>
  );
}
