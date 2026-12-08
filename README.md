# LooShield

**Weather apps tell you it's 44°C. LooShield tells outdoor workers when it is safe to work, in their language.**

("Loo" is the hot, dry summer wind of North India.)

**Live demo:** https://looshield.vercel.app

Built for **PromptWars x synarch (Hack2Skill) 2026**, theme "The Future We Need".

---

## The problem

Heatwaves in India are getting longer, hotter and more humid every year. The people most at risk can't stay indoors: delivery riders, construction workers, farm labourers, street vendors and traffic police. Humid heat is especially dangerous because sweat stops cooling the body.

Weather apps show a temperature. They don't give **job-specific, local-language guidance** on when to work, when to rest and which warning signs to watch for.

### Why it will grow over the next 5 years

- Heatwaves are arriving earlier, lasting longer and getting more humid as the climate warms. Humid heat (high wet-bulb temperature) is the kind the body cannot cool down from.
- India's outdoor workforce is huge and growing, especially gig delivery work, so more people are exposed for longer every summer.
- Heat-action plans exist in many cities, but the guidance rarely reaches individual workers, in their language, for their job, hour by hour. LooShield is built to close that last-mile gap.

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

Requirements: Node.js 22.6+ (24 recommended) and npm.

```powershell
git clone https://github.com/s4m-ateur/looshield.git
cd looshield
npm install
copy .env.example .env.local
# edit .env.local: set GEMINI_API_KEY (free key from Google AI Studio).
# AI_MODEL is optional (default gemini-3.5-flash-lite). Without a key the rule-based plan is used.
npm run dev
```

Then open http://localhost:3000.

Useful scripts:

| Command | What it does |
|---|---|
| `npm test` | Runs all unit tests (Node's built-in test runner, no extra packages) |
| `npm run test:heat` | Runs only the heat-risk logic tests |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | TypeScript strict type check |
| `npm run check` | All of the above plus a production build |

## Quality, testing and security

- **Tests:** `tests/heat.test.ts` checks the wet-bulb formula against Stull's published example, every risk threshold, the heavy-work rule, the +°C offset and safe-window edge cases. `tests/weather.test.ts` mocks `fetch` to test Open-Meteo parsing (including missing `uv_index`), API and network errors, input validation, caching and cancellation. `tests/format.test.ts` covers time and date labels.
- **CI:** GitHub Actions runs lint, type check, tests, build and `npm audit` on every push.
- **Security:** no API keys in the browser (the AI call will be server-side only), `.env*` files are git-ignored, strict security headers (Content-Security-Policy that only allows this site and the Open-Meteo APIs, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a Permissions-Policy that only allows geolocation). All user input and every API response is validated before use.
- **Efficiency:** the page is statically prerendered; there are no chart or UI libraries. Search is debounced, stale requests are cancelled, requests time out after 12 s, and forecast, search and archive replies are cached in memory. Changing the job re-scores the data without refetching.
- **Accessibility:** mobile-first at 375 px, high-contrast colours for bright sunlight, tap targets of 44 px or more, a skip link, labelled controls, live announcements for results and errors, visible focus rings, reduced-motion support, and every risk colour also has an icon and a word.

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
