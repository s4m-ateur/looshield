/** WhatsApp share URL: wa.me with the plan summary and a link back to the app, URL-encoded. */
export function whatsappUrl(text: string, site: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text.trim()}\n\n${site}`)}`;
}