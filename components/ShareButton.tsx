"use client";

import { useMemo, useState, useSyncExternalStore, type MouseEvent } from "react";
import { useLang } from "@/components/LangProvider";
import { buildShareMessage, whatsappUrl } from "@/lib/share";

type Props = {
  /** The plan's shareText, already in the chosen language. */
  text: string;
  /** True when the plan is for the May 2024 replay, not today's forecast. */
  replay: boolean;
};

type Device = "server" | "touch-share" | "touch" | "desktop";

/** App link for the message: NEXT_PUBLIC_SITE_URL if set, else the address this page was opened from. */
function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/+$/, "");
  return typeof window === "undefined" ? "" : window.location.origin;
}

/** Phones/tablets (touch-first) use the native share sheet when the browser has one; desktops use wa.me. */
function readDevice(): Device {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (!touch) return "desktop";
  return typeof navigator.share === "function" ? "touch-share" : "touch";
}
const noSubscribe = () => () => {};

export default function ShareButton({ text, replay }: Props) {
  const { t } = useLang();
  const device = useSyncExternalStore(noSubscribe, readDevice, (): Device => "server");
  const [copy, setCopy] = useState<{ message: string; state: "copied" | "failed" } | null>(null);

  // Built as soon as the plan is shown, so nothing async has to happen at tap time.
  const message = useMemo(
    () =>
      buildShareMessage({
        shareText: text,
        site: siteUrl(),
        replayNote: replay ? t.plan.shareReplay : undefined,
        emergency: t.plan.shareEmergency,
      }),
    [text, replay, t],
  );
  const href = useMemo(() => whatsappUrl(message), [message]);
  const copyState = copy?.message === message ? copy.state : "idle";

  function onShare(e: MouseEvent<HTMLAnchorElement>) {
    if (device !== "touch-share") return; // plain link: the browser follows href itself
    e.preventDefault();
    // Called synchronously inside the tap, so the browser treats it as a user action.
    // The app link is already inside the text: passing it again as `url` makes some apps show it twice
    // and WhatsApp on Android sometimes drops a separate url.
    navigator.share({ title: "LooShield", text: message }).catch((err: unknown) => {
      // Cancelled by the user: do nothing. Any other refusal: open WhatsApp via the link instead.
      if (err instanceof DOMException && err.name === "AbortError") return;
      window.location.href = href;
    });
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(message);
      setCopy({ message, state: "copied" });
    } catch {
      setCopy({ message, state: "failed" });
    }
  }

  const desktop = device === "desktop";
  return (
    <div className="mt-5">
      <div className="flex gap-2">
        <a
          href={href}
          onClick={onShare}
          // New tab only on desktop; on phones wa.me opens the WhatsApp app from the same tab.
          target={desktop ? "_blank" : undefined}
          rel={desktop ? "noopener noreferrer" : undefined}
          className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1a7f4b] px-4 text-lg font-extrabold text-white shadow-lg hover:bg-[#156a3e] motion-safe:active:scale-95"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-current">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
          </svg>
          {t.plan.share}
        </a>
        <button
          type="button"
          onClick={() => void copyText()}
          className="min-h-14 shrink-0 rounded-2xl border-2 border-[#1a7f4b] bg-white px-3 text-base font-bold text-[#145c37] hover:bg-green-50"
        >
          <span aria-hidden="true">{copyState === "copied" ? "✅ " : "📋 "}</span>
          {copyState === "copied" ? t.plan.copied : t.plan.copy}
        </button>
      </div>
      <p className="mt-2 text-center text-sm font-medium text-stone-700" aria-live="polite">
        {copyState === "failed" ? t.plan.copyFailed : copyState === "copied" ? t.plan.copied : t.plan.shareHint}
      </p>
      {copyState === "failed" && (
        <textarea
          readOnly
          value={message}
          aria-label={t.plan.copy}
          rows={6}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-2 w-full rounded-xl border-2 border-stone-300 p-2 text-base text-ink"
        />
      )}
    </div>
  );
}
