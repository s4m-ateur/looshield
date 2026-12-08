# LooShield — Project Brief for Claude Code

> Read this whole file before writing any code. It is the single source of truth for this project.

## 0. Context and hard constraints

- **Event:** PromptWars x synarch (Hack2Skill), a solo online "vibe coding" hackathon.
- **Challenge theme:** "The Future We Need". Build a working solution to a problem that will grow over the next 5 years. It must not be a clone of an existing popular app.
- **Judging:** innovation, creativity, problem-solving, functionality, user experience, overall execution.
- **Deadline:** submission closes **9 Dec 2026, 5:00 PM IST**. The app **must be deployed** with a public URL.
- **Builder:** one person, using Claude Code. Prefer simple, robust choices over clever ones. Ship a working MVP first, then add stretch features.
- **Windows machine.** Give shell commands that work in PowerShell / cmd.

## 1. The idea in one line

Weather apps tell you it's 44°C. **LooShield tells outdoor workers when it is safe to work, in their language.**

("Loo" is the name for the hot, dry summer wind in North India.)

## 2. Problem

Heatwaves in India are getting longer, hotter and more humid every year. The people most at risk can't stay indoors: delivery riders, construction workers, farm labourers, street vendors, traffic police. Humid heat is especially dangerous because sweat stops cooling the body. Existing weather apps show a temperature but give no **actionable, job-specific, local-language guidance** on when to work, when to rest and what warning signs to watch for.

## 3. Users / stakeholders

- **Primary users:** gig delivery riders, construction workers, farmers and farm labourers, street vendors / guards / traffic police.
- **Decision-makers:** contractors and site supervisors (set shift timings), gig platforms.
- **Beneficiaries:** families, hospitals, city heat-action-plan teams, NGOs and labour unions.

## 4. Features

### MVP (must ship)
1. **Location picker:** search a city by name (Open-Meteo geocoding), plus a "Use my location" button (browser geolocation). Default suggestions: Delhi, Ahmedabad, Nagpur, Lucknow, Chennai, Hyderabad.
2. **Work-type picker:** Delivery rider, Construction worker, Farmer / farm labour, Street vendor / outdoor guard. Each has a workload level (see §6).
3. **48-hour heat-risk timeline:** hourly bars coloured by risk level:
   - 🟢 Safe · 🟡 Caution · 🔴 Danger · ⚫ Extreme
   Each hour shows the time, temperature, "feels like" temperature and humidity on hover/tap.
4. **Safe work windows:** highlight the best continuous working blocks between 5 AM and 8 PM (e.g. "Today: 6–11 AM, 6–8 PM").
5. **AI safety plan:** a short, practical plan generated for this city + job + forecast, in **Hindi or English** (toggle). Covers when to work, break and water schedule, what to wear, warning signs of heat exhaustion/heat stroke, what to do in an emergency.
6. **Share on WhatsApp:** a button that opens `https://wa.me/?text=<urlencoded plan summary + link>`.
7. **"Replay a real heatwave" demo mode:** it is December, so live forecasts will look safe. This button loads real historical data from a past severe heatwave (default: **Delhi, 26–28 May 2024**) from the Open-Meteo archive and runs it through the same pipeline. A visible banner must say "Replaying historical data: Delhi, May 2024".
8. **Language toggle (EN / हिंदी):** UI labels and the AI plan switch language.
9. **Safety disclaimer + emergency numbers:** "This is guidance, not medical advice. In an emergency call **112** (national emergency) or **108** (ambulance)."

### Stretch (only after the MVP is deployed)
1. **Employer mode:** a contractor enters a shift (e.g. 9 AM–6 PM) and number of workers. The AI suggests a safer shift schedule using the safe windows, with rotation and break plan.
2. **"+°C future" slider:** 0 to +2.0°C in 0.5 steps. Adds the offset to the temperature, recomputes risk, and shows "In a +1.5°C world, safe working hours drop from X to Y". This makes the "future problem" visible to judges.
3. **Air-quality layer:** Open-Meteo air-quality API (`pm2_5`, `us_aqi`) as an extra risk signal (relevant for Delhi winters).
4. **PWA basics:** manifest + icons so it can be added to a phone home screen.

## 5. Data sources (all free, no API key)

Open-Meteo is free for non-commercial use and needs no key. Add the attribution "Weather data by Open-Meteo.com" in the footer.

- **Geocoding:**
  `https://geocoding-api.open-meteo.com/v1/search?name=Delhi&count=5&language=en&format=json`
- **Forecast (live):**
  `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,wind_speed_10m&forecast_days=3&timezone=auto`
- **Historical (replay mode):**
  `https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date=2024-05-26&end_date=2024-05-28&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=auto`
- **Air quality (stretch):**
  `https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&hourly=pm2_5,us_aqi&timezone=auto`

Check the live Open-Meteo docs if a variable name is rejected, and handle missing variables (e.g. `uv_index` may be absent in the archive) gracefully.

## 6. Heat-risk logic (pure functions, unit-testable)

Put this in `lib/heat.ts`. No UI code in this file.

### 6.1 Wet-bulb temperature (Stull 2011 approximation)
T in °C, RH in %:
```
Tw = T*atan(0.151977*sqrt(RH + 8.313659))
   + atan(T + RH) - atan(RH - 1.676331)
   + 0.00391838*RH^1.5*atan(0.023101*RH)
   - 4.686035
```
(atan in radians.)

### 6.2 Risk level per hour
Compute two levels and take the **higher** one:

| Level | Feels-like (apparent_temperature) | Wet-bulb |
|---|---|---|
| 0 Safe | < 32°C | < 26°C |
| 1 Caution | 32–39°C | 26–28°C |
| 2 Danger | 39–46°C | 28–31°C |
| 3 Extreme | ≥ 46°C | ≥ 31°C |

Then adjust for workload:
- **Heavy work** (construction, farming): if level ≥ 1, add +1 (max 3).
- **Moderate work** (delivery): no change.
- **Light work** (vendor/guard): no change.

These thresholds are a simplified heuristic for this prototype. Keep them as named constants at the top of the file so they are easy to tune, and say "simplified heuristic" in the UI's "How we calculate risk" info box.

### 6.3 Safe work windows
- Consider hours 05:00–20:00 local time.
- A window is a run of consecutive hours with level ≤ 1, at least 2 hours long.
- Return windows per day, sorted by start time, plus total safe hours per day.

### 6.4 Future offset (stretch)
`riskFor(hour, offsetC)` adds `offsetC` to both temperature and apparent temperature before computing levels.

## 7. AI safety plan

- **Server-side only.** Create a Next.js route handler at `app/api/plan/route.ts`. **Never** expose the API key to the browser.
- **Provider:** Google Gemini by default (free tier via Google AI Studio), key in `GEMINI_API_KEY`, model name in `AI_MODEL`. Use the current official Gemini SDK or REST API (check the latest docs for the package name and model names). Keep the provider call in one small module (`lib/ai.ts`) so it can be swapped for another provider.
- **Input to the model:** city, job type, language, the per-hour risk summary (not the raw JSON: send a compact summary such as "Today: Extreme 12–16h, Danger 10–12h & 16–18h; Safe windows 6–10h, 18–20h; peak feels-like 49°C at 14h").
- **Output format:** ask for JSON:
  ```json
  {
    "headline": "one short line",
    "workPlan": ["3-5 bullet points with specific times"],
    "waterAndBreaks": ["2-3 bullets"],
    "warningSigns": ["3-4 bullets"],
    "emergency": "one line incl. 112 / 108",
    "shareText": "WhatsApp-ready summary under 500 characters"
  }
  ```
  Validate the JSON; on failure retry once, then fall back.
- **Tone:** simple words, short sentences, respectful, no jargon. Hindi output must be in Devanagari, plain everyday Hindi.
- **Rule-based fallback (required):** if there is no API key, the call fails or it times out (> 12 s), generate the plan from templates in `lib/fallbackPlan.ts` using the computed safe windows. The demo must never break because of the AI.
- **Safety:** the prompt must instruct the model to not give medication doses and to always say to seek medical help for heat-stroke symptoms (confusion, fainting, no sweating, very high body temperature).

## 8. Tech stack

- **Next.js (App Router) + TypeScript + Tailwind CSS.**
- No database, no login, no auth.
- Keep dependencies minimal. Build the timeline with plain divs + Tailwind (no chart library unless it is clearly needed).
- **Deploy on Vercel.** Set `GEMINI_API_KEY` and `AI_MODEL` as environment variables there.
- Provide `.env.example` with the variable names (no real values). Make sure `.env*` (except `.env.example`) is in `.gitignore`.

### Suggested structure
```
app/
  page.tsx              # main screen
  layout.tsx
  api/plan/route.ts     # AI plan endpoint
components/
  LocationPicker.tsx
  JobPicker.tsx
  RiskTimeline.tsx
  SafeWindows.tsx
  SafetyPlan.tsx
  ShareButton.tsx
  ReplayBanner.tsx
  LanguageToggle.tsx
  FutureSlider.tsx      # stretch
  EmployerMode.tsx      # stretch
lib/
  weather.ts            # Open-Meteo fetchers (forecast, archive, geocoding)
  heat.ts               # wet-bulb, risk levels, safe windows (pure)
  ai.ts                 # provider call
  fallbackPlan.ts       # template-based plan
  i18n.ts               # EN / HI UI strings
```

## 9. UI / UX requirements

- **Mobile-first.** Most users are on cheap Android phones outdoors in bright sun: high contrast, large tap targets (≥ 44 px), big text, minimal typing.
- Colour is never the only signal: each risk bar also has an icon or label (Safe / Caution / Danger / Extreme).
- A clear, warm visual identity (orange/red heat palette on a light background works well in sunlight). Header: "LooShield" + tagline.
- Main flow on one screen, top to bottom: location → job → "Today at a glance" summary card (peak feels-like, safe hours, worst hours) → timeline → safe windows → AI plan → share button.
- Loading skeletons while fetching; friendly error messages with a retry button.
- A small "How we calculate risk" expandable info box.
- Footer: Open-Meteo attribution, disclaimer, emergency numbers.

## 10. Build order (commit after each phase)

1. **Scaffold:** Next.js + TS + Tailwind, basic layout, `.env.example`, `.gitignore`. Run it locally.
2. **Data:** `lib/weather.ts` with geocoding + forecast + archive fetchers. Location picker working.
3. **Logic:** `lib/heat.ts` (wet-bulb, risk levels, safe windows) with a few quick tests or a test script for known inputs.
4. **Timeline + safe windows + summary card** rendering from real data.
5. **Replay heatwave mode** with banner.
6. **AI plan** endpoint + `SafetyPlan` component + rule-based fallback.
7. **Hindi toggle + WhatsApp share.**
8. **Deploy to Vercel**, verify the live URL on a phone-sized viewport. ← MVP done
9. Stretch: future slider → employer mode → air quality → PWA.
10. **README** (see §12).

After each phase, tell me what was built, how to check it, and what's next. Ask before adding any new dependency that isn't in this brief.

## 11. Acceptance checklist

- [ ] Selecting "Delhi" + "Construction worker" shows a 48-hour coloured timeline from live data.
- [ ] "Replay May 2024 heatwave" shows mostly Danger/Extreme in the afternoon, with a visible replay banner.
- [ ] Safe windows are listed per day and match the timeline.
- [ ] The AI plan appears in English and in Hindi; with the API key removed, the fallback plan still appears.
- [ ] The WhatsApp button opens a pre-filled message.
- [ ] No API key in client bundles or in the git repo.
- [ ] Works at 375 px width; no horizontal scrolling.
- [ ] Deployed on Vercel with a public URL.
- [ ] `npm run build` passes with no type errors.

## 12. README (for submission)

Include: problem, who it helps, how it works (data → risk logic → AI plan), screenshots, live link, tech stack, how to run locally, how risk is calculated (and that it's a simplified heuristic), data attribution, future scope (employer dashboards, gig-platform integration, SMS/IVR for feature phones, city heat-action-plan dashboards, more Indian languages).

## 13. Demo script (2 minutes)

1. "By 2030, millions of Indian outdoor workers will face heat their bodies can't cool down from."
2. Open the app → Delhi → Construction worker. "It's December, so today looks safe."
3. Tap **Replay May 2024 heatwave**: the timeline turns red/black. Point at safe windows.
4. Show the AI plan, switch to Hindi, tap **Share on WhatsApp**.
5. (Stretch) Drag the +°C slider: "In a +1.5°C world, safe working hours shrink from X to Y."
6. Close: "Weather apps tell you it's 44°C. LooShield tells workers when it's safe to work."
