"use client";

import LanguageToggle from "@/components/LanguageToggle";
import { useLang } from "@/components/LangProvider";

export default function Header() {
  const { t } = useLang();
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-loo-700 via-red-700 to-red-900 text-white">
      {/* Decorative sun and heat waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="pointer-events-none absolute -right-12 -top-14 h-56 w-56 text-yellow-200/40 motion-safe:animate-[spin_60s_linear_infinite]"
      >
        <circle cx="100" cy="100" r="42" fill="currentColor" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="96" y="18" width="8" height="30" rx="4" fill="currentColor" transform={`rotate(${i * 30} 100 100)`} />
        ))}
      </svg>
      <svg aria-hidden="true" viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-6 w-full text-sand">
        <path d="M0 40 V22 Q50 6 100 22 T200 22 T300 22 T400 22 V40 Z" fill="currentColor" />
      </svg>

      <div className="relative mx-auto max-w-2xl px-4 pb-10 pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex min-w-0 items-center gap-1 rounded-full bg-black/25 px-3 py-1 text-sm font-bold">
            <span aria-hidden="true">☀️</span> <span className="truncate">{t.header.badge}</span>
          </p>
          <LanguageToggle />
        </div>
        <h1 className="mt-3 flex items-center gap-2 text-4xl font-black tracking-tight drop-shadow-sm sm:text-5xl">
          <span aria-hidden="true">🛡️</span>LooShield
        </h1>
        <p className="mt-2 max-w-md text-xl font-bold leading-snug drop-shadow-sm sm:text-2xl">
          {t.header.line1}
          <br />
          {t.header.line2a}
          <span className="underline decoration-yellow-300 decoration-4 underline-offset-4">{t.header.line2b}</span>.
        </p>
        {/* Problem framing for "The Future We Need": the growing risk and who it hits. */}
        <p className="mt-3 max-w-lg text-base font-semibold leading-snug">{t.header.future}</p>
      </div>
    </header>
  );
}
