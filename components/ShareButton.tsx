"use client";

import { useLang } from "@/components/LangProvider";
import { whatsappUrl } from "@/lib/share";

const FALLBACK_SITE = "https://looshield.vercel.app";


export default function ShareButton({ text }: { text: string }) {
  const { t } = useLang();
  const site = typeof window === "undefined" ? FALLBACK_SITE : window.location.origin;
  return (
    <div className="mt-5">
      <a
        href={whatsappUrl(text, site)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#1a7f4b] px-4 text-lg font-extrabold text-white shadow-lg hover:bg-[#156a3e] motion-safe:active:scale-95"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-current">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
        </svg>
        {t.plan.share}
      </a>
      <p className="mt-2 text-center text-sm font-medium text-stone-700">{t.plan.shareHint}</p>
    </div>
  );
}
