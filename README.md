# LooShield

**Weather apps tell you it's 44°C. LooShield tells outdoor workers when it is safe to work, in their language.**

("Loo" is the hot, dry summer wind of North India.)

- **Live app:** https://looshield.vercel.app
- **Code:** https://github.com/s4m-ateur/looshield
- **Built for:** PromptWars x synarch (Hack2Skill) 2026, theme "The Future We Need"

---

## The problem

Indian heatwaves are getting longer, hotter and more humid every year. The people most at risk can't stay indoors: delivery riders, construction workers, farm labourers, street vendors and traffic police. Humid heat is the most dangerous kind, because sweat stops cooling the body.

Weather apps show a temperature. They don't say **when this worker, doing this job, can safely work today**, in a language they read.

**Why it grows over the next 5 years:** heatwaves are starting earlier and getting more humid, India's outdoor and gig workforce keeps growing, and city heat-action plans rarely reach individual workers hour by hour.

## Who it helps

- **Workers:** delivery riders, construction workers, farmers and farm labourers, street vendors, guards, traffic police.
- **Decision-makers:** contractors and site supervisors who set shifts, gig platforms.
- **Beneficiaries:** families, hospitals, city heat-action-plan teams, NGOs, labour unions.

## Features

- **City search or "Use my location"**, with one-tap chips for six hot Indian cities.
- **Job picker:** delivery rider, construction worker, farmer, street vendor / guard. Heavier work raises the risk.
- **48-hour timeline:** hourly bars marked Safe ✅ / Caution ⚠️ / Danger 🔥 / Extreme 🚫. Each risk has an icon and a word, not just a colour. Tap a bar for temperature, feels-like, humidity, wet-bulb and wind.
- **"Today at a glance" card and best work windows:** the safest continuous blocks between 5 AM and 8 PM, per day.
- **Safety plan:** when to work, water and break schedule, clothing, warning signs and emergency steps, written by AI (Google Gemini). If the AI is unavailable or slow (more than 12 s), a built-in rule-based plan appears instead, so the app never breaks.
- **English / हिंदी toggle:** every label, time ("सुबह 6–10 बजे") and the safety plan switch language.
- **Read aloud:** 🔊 reads the plan in Hindi or English using the phone's own voice (no extra service).
- **Share on WhatsApp:** opens the phone's share sheet (or WhatsApp Web on desktop) with a short plan summary, the emergency numbers and the link. "Copy text" is a backup.
- **WhatsApp link preview:** shared links show a LooShield card (Open Graph image).
- **Replay a real heatwave:** in winter, live forecasts look safe. One tap replays real hourly data from Delhi, 26–28 May 2024, with a clear banner saying it is a replay.
- **"+°C future" slider:** add 0.5 to 2°C of warming and see the timeline and safe windows change: *"In a +2°C world, safe working hours on Sun, 26 May drop from 7 to 4."* It is labelled as a future view, never as the forecast.
- **Emergency numbers on every screen:** 112 (national emergency) and 108 (ambulance).

## Screenshots

| Main screen | Heatwave replay | +°C future slider | Hindi plan | Share |
|---|---|---|---|---|
| <img src="docs/screenshots/1-main.png" width="180" alt="Main screen: city and job pickers"> | <img src="docs/screenshots/2-heatwave.png" width="180" alt="Replay of the May 2024 Delhi heatwave showing Extreme risk"> | <img src="docs/screenshots/3-future-slider.png" width="180" alt="Future slider at +2°C: safe hours drop from 7 to 4"> | <img src="docs/screenshots/4-hindi-plan.png" width="180" alt="AI safety plan in Hindi with read-aloud button"> | <img src="docs/screenshots/5-share.png" width="180" alt="Share on WhatsApp and Copy text buttons"> |

## How it works

```
Open-Meteo (forecast / 2024 archive)  →  heat-risk logic  →  safe work windows  →  safety plan (AI or rules, EN / हिंदी)  →  read aloud / WhatsApp
```

1. **Data:** the browser fetches 48 hours of hourly temperature, humidity, feels-like, UV and wind from Open-Meteo (no key needed). Replay mode uses the Open-Meteo archive.
2. **Risk logic:** `lib/heat.ts` (pure functions) scores each hour from the feels-like and wet-bulb temperatures, adjusted for workload, and finds the safe windows.
3. **Safety plan:** the browser sends only a compact summary (e.g. "Extreme 10 AM–6 PM; safe 5–7 AM; peak feels-like 44°C at 1 PM") to our server route `/api/plan`. The server calls Gemini with the key kept server-side, validates the JSON reply, and falls back to templates in `lib/fallbackPlan.ts` on any error or timeout.

## How risk is calculated

> A **simplified heuristic** for a prototype, not a medical or occupational-safety standard.

**Wet-bulb temperature** (Stull 2011), T in °C, RH in %:

```
Tw = T·atan(0.151977·√(RH + 8.313659)) + atan(T + RH) − atan(RH − 1.676331)
   + 0.00391838·RH^1.5·atan(0.023101·RH) − 4.686035
```

Each hour takes the **higher** of these two levels:

| Level | Feels-like | Wet-bulb |
|---|---|---|
| ✅ Safe | < 32°C | < 26°C |
| ⚠️ Caution | 32–39°C | 26–28°C |
| 🔥 Danger | 39–46°C | 28–31°C |
| 🚫 Extreme | ≥ 46°C | ≥ 31°C |

- **Heavy work** (construction, farming): Caution or worse moves up one level (max Extreme).
- **Safe windows:** 2+ consecutive hours between 05:00 and 20:00 at Caution or lower.
- **+°C slider:** adds the offset to temperature and feels-like, recomputes wet-bulb and all levels.

## Tech stack

- Next.js 16 (App Router) + TypeScript (strict) + Tailwind CSS 4, no chart or UI libraries
- Open-Meteo geocoding, forecast and archive APIs
- Google Gemini REST API (server-side only) + rule-based fallback
- Browser Web Speech and Web Share APIs; `next/og` for the preview image; Noto Sans Devanagari via `next/font`
- Hosted on Vercel; GitHub Actions CI

## Run locally

Needs Node.js 22.6+ (24 recommended). In PowerShell:

```powershell
git clone https://github.com/s4m-ateur/looshield.git
cd looshield
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. To get AI plans, put a free Google AI Studio key in `.env.local` as `GEMINI_API_KEY`. Without it, the rule-based plan is used. `AI_MODEL` and `NEXT_PUBLIC_SITE_URL` are optional.

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / strict TypeScript |
| `npm run check` | Lint + typecheck + tests + production build |

## Quality, testing and security

- **Tests (53, Vitest):** `/api/plan` validation (valid → 200 fallback, invalid → 400/413/415), wet-bulb formula, every threshold, workload rule, +°C offset, safe windows, Open-Meteo parsing and errors (mocked `fetch`), Hindi/English date and time labels, plan validation and fallback, EN/HI string parity, WhatsApp message length and encoding.
- **CI:** lint, type check, tests, build and `npm audit` on every push.
- **Security:** the Gemini key stays on the server (never in the browser bundle or git); request size limits, input validation and rate limiting on `/api/plan`; strict Content-Security-Policy and security headers.
- **Accessibility:** mobile-first at 375 px, sunlight-friendly contrast, 44 px+ tap targets, labelled controls, screen-reader announcements, reduced-motion support.

## Safety

This is guidance, not medical advice. In an emergency call **112** (national emergency) or **108** (ambulance).

## Data attribution

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## Future scope

- **Employer / contractor mode:** suggest safer shift schedules, rotations and breaks for a whole crew.
- **Air-quality alerts:** add PM2.5 / AQI as an extra risk signal (Delhi winters).
- **Installable app (PWA):** add to home screen, works on weak networks.
- **SMS and voice-call alerts** for feature phones.
- **More Indian languages:** Marathi, Gujarati, Tamil, Telugu, Bengali and more.
- **Integrations:** gig platforms (shift delivery slots away from Extreme hours) and city heat-action-plan dashboards.

## License

[MIT](LICENSE) © 2026 Sam (s4m-ateur)
