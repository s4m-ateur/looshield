"use client";

import { useLang } from "@/components/LangProvider";
import { LANGS, STRINGS } from "@/lib/i18n";

/** EN / हिंदी switch. Big buttons, aria-pressed, each labelled in its own language. */
export default function LanguageToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.header.toggleLabel} className="flex rounded-full bg-black/30 p-1 shadow-inner">
      {LANGS.map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            onClick={() => setLang(l)}
            className={`min-h-11 min-w-14 rounded-full px-3 text-base font-extrabold transition-colors ${
              active ? "bg-white text-loo-800 shadow" : "text-white hover:bg-white/15"
            }`}
          >
            {l === "en" ? "EN" : STRINGS.hi.langName}
          </button>
        );
      })}
    </div>
  );
}
