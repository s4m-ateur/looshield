"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLang } from "@/components/LangProvider";

type Props = {
  /** Plan text, one sentence or bullet per entry, already in the chosen language. */
  parts: string[];
};

const supported = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/** Voices load asynchronously in Chrome; re-render when they arrive. */
function subscribeVoices(cb: () => void) {
  if (!supported()) return () => {};
  speechSynthesis.addEventListener("voiceschanged", cb);
  return () => speechSynthesis.removeEventListener("voiceschanged", cb);
}
/** Id of the current reading, so callbacks from a stopped reading are ignored (the page speaks one thing at a time). */
let currentRun = 0;
const voiceCount = () => (supported() ? speechSynthesis.getVoices().length : 0);

/** Best voice for a BCP-47 tag: exact match (hi-IN), then same language (hi), else none. */
function pickVoice(tag: string): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  const norm = (s: string) => s.replace("_", "-").toLowerCase();
  const base = tag.split("-")[0];
  return voices.find((v) => norm(v.lang) === tag.toLowerCase()) ?? voices.find((v) => norm(v.lang).startsWith(base));
}

/** Play / Stop button that reads the safety plan with the browser's own speech engine. */
export default function ReadAloud({ parts }: Props) {
  const { lang, t } = useLang();
  const canSpeak = useSyncExternalStore(() => () => {}, supported, () => false);
  const voices = useSyncExternalStore(subscribeVoices, voiceCount, () => 0);
  const [speaking, setSpeaking] = useState(false);
  const tag = lang === "hi" ? "hi-IN" : "en-IN";
  const text = parts.join("\n");

  // Stop reading when the plan or language changes, and when leaving the page.
  useEffect(() => {
    return () => {
      if (supported()) speechSynthesis.cancel();
      currentRun++;
      setSpeaking(false);
    };
  }, [text, lang]);

  if (!canSpeak) return null;

  function toggle() {
    // Everything happens synchronously inside the tap, which iPhone Safari requires.
    speechSynthesis.cancel();
    const run = ++currentRun;
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const voice = pickVoice(tag);
    // One utterance per line: Chrome stops long single utterances after ~15 s.
    const lines = parts.map((p) => p.trim()).filter(Boolean);
    lines.forEach((line, i) => {
      const u = new SpeechSynthesisUtterance(line);
      u.lang = tag;
      if (voice) u.voice = voice;
      u.rate = 0.95;
      if (i === lines.length - 1) u.onend = () => run === currentRun && setSpeaking(false);
      u.onerror = () => run === currentRun && setSpeaking(false);
      speechSynthesis.speak(u);
    });
    setSpeaking(true);
  }

  const noHindiVoice = lang === "hi" && voices > 0 && !pickVoice("hi-IN");

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={speaking}
        className={`flex min-h-12 items-center gap-2 rounded-xl px-4 text-base font-extrabold ${
          speaking ? "bg-ink text-white" : "border-2 border-loo-700 bg-white text-loo-800 hover:bg-loo-50"
        }`}
      >
        <span aria-hidden="true">{speaking ? "⏹️" : "🔊"}</span>
        {speaking ? t.plan.stopReading : t.plan.readAloud}
      </button>
      {noHindiVoice && <p className="mt-1 text-sm font-medium text-stone-700">{t.plan.noHindiVoice}</p>}
    </div>
  );
}
