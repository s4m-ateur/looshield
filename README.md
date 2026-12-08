# LooShield

**Weather apps tell you it's 44°C. LooShield tells outdoor workers when it is safe to work, in their language.**

("Loo" is the hot, dry summer wind of North India.)

- **Live app:** https://looshield.vercel.app
- **Code:** https://github.com/s4m-ateur/looshield
- **Built for:** PromptWars x synarch (Hack2Skill) 2026

---

## Chosen vertical: The Future We Need

**Focus areas:** 🌍 Climate & Sustainability · 🩺 Future of Healthcare · 🧰 Future of Work

**The future problem.** Indian heatwaves are getting longer, hotter and more humid every year, and they start earlier each summer. Humid heat is the most dangerous kind, because sweat stops cooling the body. At the same time India's outdoor and gig workforce keeps growing. Over the next 5 years, more people will do hard physical work in heat their bodies can't cool down from.

**The gap.** Weather apps show a temperature. They don't say **when this worker, doing this job, can safely work today**, in a language they read. City heat-action plans rarely reach individual workers hour by hour.

**What LooShield does.** It turns an hourly forecast into a job-specific heat-risk timeline, safe work windows and a short safety plan in English or Hindi, ready to share on WhatsApp.

## Persona: who it is for

- **Primary users:** Indian outdoor workers: gig delivery riders, construction workers, farmers and farm labourers, street vendors, guards and traffic police. Most use a low-cost Android phone, outdoors, in bright sun.
- **Decision-makers:** contractors and site supervisors who set shift timings, and gig platforms.
- **Beneficiaries:** families, hospitals, city heat-action-plan teams, NGOs and labour unions.

*Example:* Ramesh, a construction worker in Delhi, opens the link a co-worker shared on WhatsApp, taps "Construction worker" and sees that 10 AM–6 PM is Extreme today. He works 5–10 AM, rests in the afternoon, and forwards the Hindi plan to his crew.

## Features

- **City search or "Use my location"**, with one-tap chips for six hot Indian cities.
- **Job picker:** delivery rider, construction worker, farmer, street vendor / guard. Heavier work raises the risk.
- **48-hour timeline:** hourly bars marked Safe ✅ / Caution ⚠️ / Danger 🔥 / Extreme 🚫. Each risk has an icon and a word, not just a colour. Tap a bar for temperature, feels-like, humidity, wet-bulb and wind.
- **"Today at a glance" card and best work windows:** the safest continuous blocks between 5 AM and 8 PM, per day.
- **Safety plan:** when to work, water and break schedule, clothing, warning signs and emergency steps, written by AI (Google Gemini). If the AI is unavailable or slow (more than 12 s), a built-in rule-based plan appears instead, so the app never breaks.
- **English / हिंदी toggle:** every label, time ("सुबह 6–10 बजे") and the safety plan switch language.
- **Read aloud:** 🔊 reads the plan in Hindi or English using the phone's own voice (no extra service).
- **Share on WhatsApp:** opens the phone's share sheet (or WhatsApp Web on desktop) with a short plan summary, the emergency numbers and the link. "Copy text" is a backup. Shared links show a LooShield preview card (Open Graph image).
- **Replay a real heatwave:** in winter, live forecasts look safe. One tap replays real hourly data from Delhi, 26–28 May 2024, with a clear banner saying it is a replay.
- **"+°C future" slider:** add 0.5 to 2°C of warming and see the timeline and safe windows change: *"In a +2°C world, safe working hours on Sun, 26 May drop from 7 to 4."* It is labelled as a future view, never as the forecast.
- **Emergency numbers on every screen:** 112 (national emergency) and 108 (ambulance).

## Screenshots

| Main screen | Heatwave replay | +°C future slider | Hindi plan | Share |
|---|---|---|---|---|
| <img src="docs/screenshots/1-main.png" width="180" alt="Main screen: city and job pickers"> | <img src="docs/screenshots/2-heatwave.png" width="180" alt="Replay of the May 2024 Delhi heatwave showing Extreme risk"> | <img src="docs/screenshots/3-future-slider.png" width="180" alt="Future slider at +2°C: safe hours drop from 7 to 4"> | <img src="docs/screenshots/4-hindi-plan.png" width="180" alt="AI safety plan in Hindi with read-aloud button"> | <img src="docs/screenshots/5-share.png" width="180" alt="Share on WhatsApp and Copy text buttons"> |

## How it works

**User flow (one screen, top to bottom):** pick a city → pick your job → "Today at a glance" → 48-hour timeline → +°C slider → best work windows → safety plan (read aloud) → share on WhatsApp.

```mermaid
flowchart LR
  U["Worker's phone<br/>(browser)"] -->|city search / GPS| G[Open-Meteo<br/>geocoding]
  U -->|hourly forecast<br/>or May 2024 archive| W[Open-Meteo<br/>forecast / archive]
  W --> H["lib/heat.ts (pure)<br/>wet-bulb → risk level<br/>→ safe windows → +°C offset"]
  H --> UI[Timeline, glance card,<br/>safe windows]
  H -->|compact summary only| API["/api/plan<br/>(Vercel server)"]
  API -->|"validate · rate limit · cache"| AI[Google Gemini<br/>key server-side]
  AI -->|JSON plan| API
  API -.->|"no key / error / > 12 s"| FB[lib/fallbackPlan.ts<br/>rule-based plan]
  API --> P[Safety plan EN / हिंदी]
  P --> S[Read aloud · WhatsApp share]
```

1. **Data:** the browser fetches 48 hours of hourly temperature, humidity, feels-like, UV and wind from Open-Meteo (no key needed). Replay mode uses the Open-Meteo archive. Forecasts are cached in the browser for 30 minutes.
2. **Risk logic:** `lib/heat.ts` (pure functions) scores each hour from the feels-like and wet-bulb temperatures, adjusted for workload, and finds the safe windows.
3. **Safety plan:** the browser sends only a compact summary (e.g. "Extreme 10 AM–6 PM; safe 5–7 AM; peak feels-like 44°C at 1 PM") to the server route `/api/plan`. The server calls Gemini with the key kept server-side, validates the JSON reply (one retry), and falls back to templates in `lib/fallbackPlan.ts` on any error or timeout.

## Approach and logic

> A **simplified heuristic** for a prototype, not a medical or occupational-safety standard.

**Wet-bulb temperature** (Stull 2011 approximation), T in °C, RH in %:

```
Tw = T·atan(0.151977·√(RH + 8.313659)) + atan(T + RH) − atan(RH − 1.676331)
   + 0.00391838·RH^1.5·atan(0.023101·RH) − 4.686035
```

Each hour takes the **higher** of these two levels:

| Level | Feels-like (apparent temperature) | Wet-bulb |
|---|---|---|
| ✅ Safe | < 32°C | < 26°C |
| ⚠️ Caution | 32–39°C | 26–28°C |
| 🔥 Danger | 39–46°C | 28–31°C |
| 🚫 Extreme | ≥ 46°C | ≥ 31°C |

- **Workload:** heavy work (construction, farming) moves Caution or worse up one level (max Extreme). Moderate (delivery) and light work (vendor / guard) are unchanged.
- **Safe windows:** runs of 2+ consecutive hours between 05:00 and 20:00 at Caution or lower, listed per day with total safe hours.
- **Future offset:** the +°C slider adds 0.5–2°C to temperature and feels-like, then recomputes wet-bulb, levels and safe windows.
- **AI plan + fallback:** Gemini writes the plan as strict JSON (headline, work plan, water and breaks, warning signs, emergency line, share text). The prompt forbids medication doses and always says to get medical help for heat-stroke signs. Any failure gives the rule-based plan, built from the same safe windows.

All thresholds are named constants at the top of `lib/heat.ts`, so they are easy to tune.

## Assumptions and limits

- The risk levels are a **simplified heuristic**, not medical advice or an official standard.
- Accuracy depends on **Open-Meteo** model data for the area, not on a sensor at the work site.
- **Replay mode** always shows Delhi, 26–28 May 2024 (historical archive data), and says so in a banner.
- Users have a **smartphone with a browser and mobile data**. Feature phones are future scope (SMS / voice).
- **English and Hindi only** for now.
- The AI uses the **Gemini free tier**, so it has rate limits. When it is busy or slow, the rule-based plan is shown instead.

## Security

- The Gemini key lives only in server environment variables. It is never sent to the browser, never in the client bundle and never in git (`.env*` is ignored; only `.env.example` is tracked).
- `/api/plan` checks content type and body size (415 / 413), validates every field (400 on bad input), times out the AI call after 12 s, rate-limits per IP (30 per 10 minutes, then the rule-based plan) and caches answers for 30 minutes. Error replies never include internal details.
- Strict Content-Security-Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy and Permissions-Policy headers. No `dangerouslySetInnerHTML`.
- CI runs `npm audit` on every push.

## Testing

```powershell
npm test
```

69 Vitest tests cover: wet-bulb and every risk threshold (boundaries and workload), safe windows, the +°C offset, the fallback plan in English and Hindi, EN/HI string parity, `/api/plan` validation (valid → 200 with fallback, invalid → 400, plus 413 / 415), Open-Meteo parsing and errors (mocked `fetch`), date and time labels, the WhatsApp message (under 500 characters, always includes 112 / 108), the results-screen builder (`lib/dayView.ts`) and the shared runtime guards.

`npm run check` runs lint + typecheck + tests + production build. GitHub Actions runs the same on every push.

## Accessibility

- Mobile-first, no horizontal scrolling at 375 px; 44 px+ tap targets; large text and sunlight-friendly contrast (WCAG AA checked).
- Risk is always shown with a word and an icon, never colour alone.
- Semantic landmarks and headings, labelled inputs and buttons, a skip link and visible keyboard focus.
- The timeline has a screen-reader text version ("10 AM–6 PM Danger; …"), and each hour bar has a full spoken label.
- `<html lang>` follows the EN / हिंदी toggle, so screen readers switch voice.
- Animations respect `prefers-reduced-motion`.

## Tech stack

- Next.js 16 (App Router) + TypeScript (strict) + Tailwind CSS 4, no chart or UI libraries
- Open-Meteo geocoding, forecast and archive APIs
- Google Gemini REST API (server-side only) + rule-based fallback
- Browser Web Speech and Web Share APIs; `next/og` for the preview image; Noto Sans Devanagari via `next/font`
- Vitest; hosted on Vercel; GitHub Actions CI

## Run locally

Needs Node.js 22.6+ (24 recommended). In PowerShell:

```powershell
git clone https://github.com/s4m-ateur/looshield.git
cd looshield
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. To get AI plans, put a free Google AI Studio key in `.env.local` as `GEMINI_API_KEY`. Without it, the rule-based plan is used. `AI_MODEL` and `NEXT_PUBLIC_SITE_URL` are optional (see `.env.example`).

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / strict TypeScript |
| `npm run check` | Lint + typecheck + tests + production build |

## Safety

This is guidance, not medical advice. In an emergency call **112** (national emergency) or **108** (ambulance).

## Future scope

- **Employer / contractor mode:** suggest safer shift schedules, rotations and breaks for a whole crew.
- **Gig-platform integration:** shift delivery slots away from Extreme hours.
- **City heat-action-plan dashboards** for municipal teams, NGOs and unions.
- **SMS and voice-call (IVR) alerts** for feature phones.
- **More Indian languages:** Marathi, Gujarati, Tamil, Telugu, Bengali and more.
- **Air-quality alerts** (PM2.5 / AQI) and an **installable PWA** for weak networks.

## Data attribution

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## License

[MIT](LICENSE) © 2026 Sam (s4m-ateur)
