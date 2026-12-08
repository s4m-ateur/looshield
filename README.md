# LooShield

**Weather apps tell you it's 44°C. LooShield tells outdoor workers when it is safe to work, in their language.**

("Loo" is the hot, dry summer wind of North India.)

**Live demo:** coming soon

Built for **PromptWars x synarch (Hack2Skill) 2026**, theme "The Future We Need".

---

## The problem

Heatwaves in India are getting longer, hotter and more humid every year. The people most at risk can't stay indoors: delivery riders, construction workers, farm labourers, street vendors and traffic police. Humid heat is especially dangerous because sweat stops cooling the body.

Weather apps show a temperature. They don't give **job-specific, local-language guidance** on when to work, when to rest and which warning signs to watch for.

## Who it helps

- **Workers:** gig delivery riders, construction workers, farmers and farm labourers, street vendors, guards and traffic police.
- **Decision-makers:** contractors and site supervisors who set shift timings, and gig platforms.
- **Beneficiaries:** families, hospitals, city heat-action-plan teams, NGOs and labour unions.

## How it works

```
Open-Meteo forecast / archive  →  heat-risk logic  →  safe work windows  →  AI safety plan (EN / हिंदी)  →  share on WhatsApp
```

1. **Data:** pick a city (or use your location). LooShield fetches a 48-hour hourly forecast from Open-Meteo: temperature, humidity, feels-like temperature, UV and wind.
2. **Risk logic:** each hour gets a risk level (Safe, Caution, Danger, Extreme) from the feels-like temperature and the wet-bulb temperature, adjusted for how heavy the work is.
3. **Safe windows:** the app finds the best continuous working blocks between 5 AM and 8 PM.
4. **AI safety plan:** a short, practical plan for that city, job and forecast, in Hindi or English. It covers when to work, water and breaks, what to wear, warning signs and emergencies. If the AI is unavailable, a rule-based plan is used instead.
5. **Replay a real heatwave:** in winter, live forecasts look safe. Demo mode replays real data from Delhi, 26–28 May 2024.

## Screenshots

_Coming soon._

<!-- ![Timeline](docs/screenshot-timeline.png) -->
<!-- ![Safety plan in Hindi](docs/screenshot-plan-hi.png) -->

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Open-Meteo APIs (geocoding, forecast, archive), free with no key
- Google Gemini for the safety plan (server-side only), with a rule-based fallback
- Deployed on Vercel

## Run locally

Requirements: Node.js 20+ and npm.

```powershell
git clone https://github.com/s4m-ateur/looshield.git
cd looshield
npm install
copy .env.example .env.local
# edit .env.local and set GEMINI_API_KEY and AI_MODEL (optional: without them the fallback plan is used)
npm run dev
```

Then open http://localhost:3000.

## How risk is calculated

> This is a **simplified heuristic** for a prototype, not a medical or occupational-safety standard.

**Wet-bulb temperature** (Stull 2011 approximation), with T in °C and RH in %:

```
Tw = T·atan(0.151977·√(RH + 8.313659)) + atan(T + RH) − atan(RH − 1.676331)
   + 0.00391838·RH^1.5·atan(0.023101·RH) − 4.686035
```

**Risk level per hour:** the higher of the two levels below.

| Level | Feels-like | Wet-bulb |
|---|---|---|
| Safe | < 32°C | < 26°C |
| Caution | 32–39°C | 26–28°C |
| Danger | 39–46°C | 28–31°C |
| Extreme | ≥ 46°C | ≥ 31°C |

**Workload:** for heavy work (construction, farming), any level of Caution or above goes up one step, to at most Extreme.

**Safe windows:** runs of at least 2 consecutive hours between 05:00 and 20:00 with risk of Caution or lower.

## Safety

This is guidance, not medical advice. In an emergency call **112** (national emergency) or **108** (ambulance).

## Data attribution

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## Future scope

- Employer dashboards for contractors and site supervisors
- Integration with gig platforms to adjust delivery slots
- SMS / IVR alerts for feature phones
- Dashboards for city heat-action-plan teams
- More Indian languages

## License

[MIT](LICENSE) © 2026 Sam (s4m-ateur)
