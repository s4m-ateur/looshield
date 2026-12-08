import { MAX_SHARE_CHARS } from "./plan.ts";

/** WhatsApp share URL: wa.me with the message, URL-encoded. */
export function whatsappUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

type ShareParts = {
  /** The plan's own summary (AI or rule-based), in the chosen language. */
  shareText: string;
  /** App link to put at the end. */
  site: string;
  /** Replay note, added first in replay mode so nobody mistakes it for today's forecast. */
  replayNote?: string;
  /** Short emergency line, added when the summary doesn't already mention 112 and 108. */
  emergency: string;
};

/**
 * The full WhatsApp message: [replay note] + summary + [emergency line] + link, at most MAX_SHARE_CHARS.
 * Only the summary is shortened if it is too long; the note, emergency line and link always stay.
 */
export function buildShareMessage({ shareText, site, replayNote, emergency }: ShareParts): string {
  const summary = shareText.replace(/\s+/g, " ").trim();
  const needsEmergency = !(summary.includes("112") && summary.includes("108"));
  const head = replayNote ? `${replayNote}\n` : "";
  const tail = `${needsEmergency ? `\n${emergency}` : ""}\n${site}`;
  const room = MAX_SHARE_CHARS - head.length - tail.length;
  const body = summary.length <= room ? summary : `${summary.slice(0, Math.max(0, room - 1)).trimEnd()}…`;
  return `${head}${body}${tail}`;
}