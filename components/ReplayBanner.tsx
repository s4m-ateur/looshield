"use client";

import { useLang } from "@/components/LangProvider";

type Props = {
  onExit: () => void;
};

/** Always-visible notice that the page is showing historical data, not today's forecast. */
export default function ReplayBanner({ onExit }: Props) {
  const { t } = useLang();
  return (
    <div
      role="status"
      className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-y-4 border-loo-800 bg-yellow-300 px-4 py-3 text-ink shadow-md"
    >
      <p className="text-lg font-extrabold leading-snug">
        <span aria-hidden="true">⏪ </span>
        {t.replay.banner}
      </p>
      <button
        type="button"
        onClick={onExit}
        className="min-h-11 rounded-lg bg-ink px-4 text-base font-bold text-white hover:bg-stone-700"
      >
        {t.replay.back}
      </button>
    </div>
  );
}
