# AirWise AI

**Your family's urban air-quality companion** — built for Hack2Skill PromptWars Virtual, Main Challenge 06: Urban Air Quality Assistant.

AirWise turns live, city-level air-quality readings into practical family routines: when to go outside, how to travel with less exposure and emissions, and which indoor habits actually help during smog. It is a working application, not a static dashboard mockup.

---

## 1. Problem statement

Urban families face smog and poor air quality, but an AQI number alone does not answer everyday questions:

- Should the children walk to school or take transit today?
- Is it worth opening the windows for fresh air?
- How can we reduce indoor particles without expensive equipment?
- Which hours are cleaner for exercise and errands?

AirWise addresses three objectives:

1. **Navigate winter smog** using practical, low-emission daily routines.
2. **Improve indoor air quality** with realistic, affordable indoor air hacks.
3. **Understand pollution exposure** through clear, data-backed insights.

## 2. Solution architecture

```mermaid
flowchart LR
    A[Browser: React + Vite + Tailwind] -->|REST /api| B[Express API - TypeScript]
    B --> C[Open-Meteo Air Quality API]
    B --> D[Open-Meteo Geocoding API]
    B --> D2[BigDataCloud reverse geocoding]
    B -->|server-side key| E[Google Gemini API]
    B --> F[TTL cache + in-flight dedupe]
    G[Shared TypeScript rules] --> A
    G --> B
    G --> H[US EPA AQI bands, planner, alerts, indoor tips]
    A --> I[localStorage: family profile + theme]
```

Design principles:

- **Deterministic first.** Pollution categories, alerts, ventilation decisions and planner blocks use fixed rules in `shared/`.
- **AI as explanation and personalisation.** Gemini receives only current readings and explicit user preferences. It never supplies measurements.
- **No fabricated live data.** Provider failures produce an explicit unavailable state; no sample readings are substituted.
- **Separation of concerns.** Browser, server and shared domain logic are separate modules with strict TypeScript.

## 3. Key features

| Module | What it does |
| --- | --- |
| Landing page | Explains the problem, three objectives and how data becomes action. |
| AQI dashboard | Current US EPA AQI, PM2.5, PM10, O₃, NO₂, CO, category, timestamp, source, hourly and daily trends. Search any city/area worldwide, browse Indian states/UTs, or use your current location. |
| AI family assistant | Gemini-backed conversational guidance with structured JSON, household context, short answer, bullets, best window and confidence. Deterministic fallback when unavailable. |
| Daily planner | Pollution-aware morning, outdoor, commute, exercise and evening blocks; user-adjustable activity time, commute and outdoor preference. |
| Indoor centre | Ventilation tied to outdoor air, HEPA guidance, low-cost filter box, kitchen capture, dust control, humidity and smoke-free rules. Each tip has what/why/when/cost/steps. |
| Pollution insights | Hourly and daily charts, peak/low hours, day-to-day changes and a clear distinction between ambient readings, planning estimates and personal measurements. |
| Smart alerts | Poor AQI, elevated PM2.5, forecast spikes, routine changes and stale data. All thresholds are configurable. Explicitly in-app only. |
| Family profile | Optional household labels, activity preferences, commute, budget and alert settings. No medical information. |
| About & sources | Provider attribution, index bands, AI explanation and limitations. |

## 4. Technology stack

- **Frontend:** React 18, Vite 6, TypeScript (strict), Tailwind CSS 3, React Router 6, Recharts, Lucide React, Framer Motion.
- **Backend:** Node.js 20+, Express 4, TypeScript, Zod, Helmet, CORS, express-rate-limit.
- **AI:** Google Gemini `gemini-3.5-flash-lite` via REST with JSON response schema, server-side key, timeout and fallback.
- **Data:** Open-Meteo Air Quality API (CAMS ensemble), Open-Meteo Geocoding API, BigDataCloud reverse geocoding for device location labels.
- **Testing:** Vitest, Testing Library, jsdom, Supertest.
- **Deployment:** Vercel (static frontend + serverless API function), or any Node host for the compiled Express server.

## 5. Screenshots

Run the app locally and capture screenshots from the dashboard, assistant, planner and indoor guide. Screenshots are stored in `docs/screenshots/` when generated for a submission build and are not required for local development.

<!-- SCREENSHOTS -->
No binary screenshots are committed in this repository to keep it well under the 10 MB limit.

## 6. Installation

```bash
git clone <your-repository-url>
cd "AIRWISE AI"
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://localhost:3001> and Vite proxies `/api` to it.

### Environment variables

Copy `.env.example` to `.env`. Variable names only are committed; no real keys are included.

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | API port | `3001` |
| `NODE_ENV` | Runtime mode | `development` |
| `ALLOWED_ORIGINS` | Comma-separated CORS allowlist | `http://localhost:5173` |
| `GEMINI_API_KEY` | Server-only Gemini key. Leave blank for deterministic guidance. | empty |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `AIR_QUALITY_API_BASE` | Provider base URL | Open-Meteo air quality |
| `GEOCODING_API_BASE` | Geocoding base URL | Open-Meteo geocoding |
| `REVERSE_GEOCODE_API_BASE` | Device-location label provider | BigDataCloud reverse geocoding |
| `API_CACHE_TTL_MS` | Air-quality cache lifetime | `600000` |
| `AI_TIMEOUT_MS` | Gemini request timeout | `12000` |
| `PROVIDER_TIMEOUT_MS` | Provider request timeout | `8000` |
| `RATE_LIMIT_ENABLED` | Set to `false` for local tests only | enabled |
| `VITE_API_BASE` | Browser API base path | `/api` |

### Gemini setup

1. Create an API key in Google AI Studio.
2. Set `GEMINI_API_KEY` in `.env` on the **server** only.
3. Restart the API. `/api/health` reports `aiConfigured: true`.

The key is never imported by frontend code, embedded in the client bundle, logged, or returned by any endpoint. Without a key the assistant still works with labelled deterministic guidance.

## 7. API documentation

All endpoints return JSON. Errors include a safe `error` string and, for validation failures, a `details` array.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Status, AI configuration flag, provider name, timestamp. |
| `GET` | `/api/places?q=delhi` | Debounced city/area search via Open-Meteo geocoding. Minimum 2 characters. |
| `GET` | `/api/reverse-geocode?lat=28.6&lon=77.2` | Labels browser geolocation coordinates with city and state/UT. |
| `GET` | `/api/aqi?lat=28.6&lon=77.2&name=Delhi` | Current US AQI, concentrations, hourly and daily series. Add `refresh=true` to bypass cache. |
| `POST` | `/api/assistant` | Body `{ context }`; validated assistant context. Returns structured `AssistantAdvice`. Rate limited. |
| `POST` | `/api/plan` | Body `{ data, profile }`; returns deterministic daily plan. |
| `POST` | `/api/guidance` | Body `{ context }`; deterministic advice without Gemini. |

Example response fields for `/api/aqi`: `aqi`, `category.level`, `pollutants`, `hourly[]`, `daily[]`, `observedAt`, `standard`, `source`, `live`, `stale`, `notes`.

## 8. Testing and verification

```bash
npm run typecheck   # strict TypeScript checks (browser, server, tests)
npm run lint        # ESLint 9 flat config
npm test            # Vitest: domain logic, components, endpoints, AI failure paths
npm run build       # type check + production Vite build + compiled Express server
npm run verify      # all of the above in sequence
```

Tests cover:

- AQI band boundaries and deterministic guidance.
- Planner, alerts, ventilation and indoor tips.
- Dashboard loading, success and error states.
- Assistant structured response, structured failure fallback and disabled form states.
- Profile form validation and member add/remove.
- Navigation links and page switching.
- API validation, rate limiting, provider failure handling and data transformation.
- Gemini structured parsing, invalid response fallback and missing-key fallback.

## 9. Deployment

### Vercel

1. Import the repository into Vercel.
2. Set `GEMINI_API_KEY`, `ALLOWED_ORIGINS` (your Vercel domain) and other variables in **Project Settings → Environment Variables**.
3. `vercel.json` builds the Vite frontend into `dist/`, compiles the server into `dist-server/`, and deploys `api/index.js` with `dist-server/**` included for `/api/*`.

### Node host

```bash
npm ci
npm run build
npm start
```

Serve `dist/` with a static host and proxy `/api` to the Node process, or serve both from a reverse proxy. Set `NODE_ENV=production` and a strict `ALLOWED_ORIGINS`.

## 10. Security measures

- Zod validation and input sanitisation on every API body and query.
- API key only in server environment variables; no secrets in the repository or client bundle.
- CORS allowlist; wildcard origins rejected in production.
- Helmet security headers, disabled `x-powered-by`.
- Global and assistant-specific rate limits; rate limiting cannot be disabled in production.
- Request timeouts for provider and Gemini calls.
- Centralised error handler with safe client messages and no sensitive logs.
- Structured AI responses validated before display.
- Dependency review: no unused runtime dependencies; `npm audit` should be run before each release.

## 11. Known limitations

- CAMS model values represent an area (about 45 km globally, 11 km in Europe), not the air at your doorstep.
- Hourly forecasts are updated periodically and can change; recheck before long outdoor sessions.
- AirWise does not collect personal exposure measurements, health data or medical advice.
- Alerts are in-app only; no push notification service is configured.
- The in-process cache is per server instance; multi-instance deployments may cache independently.
- Gemini accuracy depends on the provider response and model availability; deterministic rules remain authoritative for AQI bands.
- Open-Meteo's free API is non-commercial; commercial use requires a provider licence.

## 12. Data sources and attribution

- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) — CAMS European and global atmospheric composition ensembles.
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) — city and area search.
- [BigDataCloud Reverse Geocode Client API](https://www.bigdatacloud.com/en/products/free-api/reverse-geocode-client-api) — labels device coordinates for “Use my current location”. No key or personal data is stored.
- Index standard: **US EPA AQI** (`us_aqi` variable). European AQI is not mixed into the interface.
- CAMS data: Copernicus Atmosphere Monitoring Service, ENSEMBLE data set. Attribution is shown in the app footer and About page.

## 13. Future improvements

- Optional browser notification permission flow with clear user consent.
- User-supplied local sensor readings, clearly separated from ambient model data.
- Multilingual guidance for additional cities and languages.
- Offline-first caching with a service worker.
- More granular route choice using traffic and road proximity data.

## 14. Repository size verification

```bash
# Exclude generated folders from the submission archive
git status --short
git count-objects -vH
du -sh --exclude=node_modules --exclude=dist --exclude=dist-server --exclude=coverage .
```

`node_modules`, `dist`, `dist-server`, `.env`, caches and logs are ignored via `.gitignore` and must not be included in the Hack2Skill submission archive.
