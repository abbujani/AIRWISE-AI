# AirWise AI — Final Engineering Report

**Date:** 30 November 2026  
**Branch / HEAD:** `main` / `5a235e0`  
**Working tree:** final-cycle changes are uncommitted (25 modified files, 6 new files)  
**Boundary:** no push, deployment, or Hack2Skill submission was performed in this cycle.

## Score and evidence comparison

The table compares previously reported evaluator evidence with the actual work in this final cycle. It does **not** invent a new evaluation score or guarantee a target score.

| Area | Previous evidence | Actual final-cycle work | Current verified evidence |
| --- | --- | --- | --- |
| Overall | Attempt 1 `95.81/100`; Attempt 2 `96.41/100`; historical rank `#665/~57,990` | Structural hardening only; no feature rewrite | No new evaluator score was requested or claimed |
| Code Quality | `88` — remaining ceiling judged structural | Split the monolithic context, extracted location-search state and profile options, added shared response contracts, injected clocks, normalized server context, sanitized logs, made Gemini config model-aware | Typecheck, lint, 85 tests and production build pass; see §6–§8 |
| Security | `99` | Preserved and tightened: server-only key, no client secret, route/class-only 500 logs, strict response contracts, sanitized provider text | High-severity audit gate clean; two known moderate React Router advisories remain |
| Efficiency | `100` | Separated profile and air-quality providers to prevent unrelated re-renders; preserved bounded cache/dedupe | Context-isolation regression test passes; production bundle builds successfully |
| Testing | `96`; suite had grown from 47 to 72 tests in Attempt 2 | Added meaningful API-contract, context-isolation, clock, location-notice, Gemini-config, server-logging and null-safety tests; fixed two stale fixtures | `85` tests across `13` files pass; no coverage percentage claimed |
| Accessibility | `98`, WCAG 2.2 AA target | Preserved landmarks, skip link, labelled controls, keyboard combobox and reduced-motion support; added error copy tests | All nine live routes: one `h1`, one `main`, named navigation, skip link, zero console errors; skip-link keyboard activation verified |
| Problem Alignment | `100` | No scope drift: nine requested modules remain and data distinctions remain explicit | Live AQI endpoint and all nine routes verified; no fabricated readings or medical certainty added |

## 1. Executive summary

The final cycle addressed the root causes behind the Code Quality plateau without rebuilding the application. The largest source of friction was structural: one oversized location component, one context that coupled profile and air-quality state, repeated unchecked DOM-string casts, successful API payloads cast to TypeScript types without runtime proof, duplicated server-side context defaults, hidden `new Date()` calls in deterministic logic, and Gemini request settings that only suited the default model.

All of those issues were corrected in place. The nine product pages, API routes, providers, cache strategy, security posture and deployment topology are unchanged in purpose. The working tree is fully verified locally, but it remains uncommitted and undeployed pending explicit approval.

## 2. Scope and baseline

The repository was inspected across source, pages, components, hooks, utilities, server routes, services, shared domain rules, types, tests, configuration, CI, deployment files, README and environment template. The baseline for this cycle was commit `5a235e0` after the approved Attempt 2 push.

The work stayed inside the existing architecture. No unrelated feature, visual redesign, router replacement, state-library migration or dependency churn was introduced. The only dependency change retained from the prior cycle is Zod `^4.6.7`, which cleared the earlier high-severity advisory.

## 3. Problem alignment and user outcomes

AirWise still answers the challenge objectives directly:

- **Navigate smog:** dashboard readings, pollution-aware planner blocks, alerts and commute guidance.
- **Improve indoor air:** ventilation advice, filter/HEPA guidance, kitchen capture, dust control, humidity and smoke-free tips with cost labels.
- **Understand exposure language:** insights clearly separate ambient city readings, planning estimates and personal measurements.

The assistant uses live context and saved household preferences but never supplies measurements. Provider failures produce explicit unavailable states. No medical information is requested, and no certainty is implied.

## 4. Architecture and separation of concerns

The established architecture remains:

- React 18 + Vite frontend with strict TypeScript.
- Express TypeScript API with Zod validation and server-side provider/Gemini access.
- `shared/` domain rules used by both browser and server.
- Open-Meteo air quality/geocoding and BigDataCloud reverse geocoding providers.
- In-process bounded cache with in-flight deduplication.
- Vercel static build plus a serverless API entry.

The final refactor improved internal boundaries:

- `src/context/AppContext.tsx` now exposes `ProfileProvider`, `AirQualityProvider`, `AppProvider`, `useProfile()` and `useAirQuality()`.
- `src/hooks/useLocationSearch.ts` owns search, geolocation, state browsing, notices and keyboard-selection state.
- `src/components/LocationSearch.tsx` is now rendering-focused.
- `src/lib/profileOptions.ts` is the single source of truth for select options and validated DOM-value reads.
- `shared/apiSchemas.ts` defines browser response contracts without duplicating server schemas.

## 5. Feature verification across the nine pages

| Route / page | Functional evidence |
| --- | --- |
| `/` Landing | Problem framing, three objectives and CTA verified by navigation tests and live route check |
| `/dashboard` AQI dashboard | Loading, success, HTTP-200 unavailable snapshot, retry/error state and live readings verified |
| `/assistant` AI assistant | Structured advice, typed questions, bounded history, busy state, clear chat, fallback and unavailable AQI verified |
| `/planner` Daily planner | Five personalised blocks and preference updates verified |
| `/indoor` Indoor guide | Outdoor-linked ventilation, category filters and budget preferences verified |
| `/insights` Insights | Hourly/day summaries, null-safe filtering and no personal-exposure claim verified |
| `/alerts` Alerts | Threshold-derived in-app alerts and preference handling verified |
| `/profile` Family profile | Validation, 12-member cap, Enter-to-add, reset, persistence and no medical fields verified |
| `/about` Sources | Provider attribution, AQI bands and limitations verified |

All nine live routes also rendered one `h1`, one `main`, named navigation landmarks and a skip link with zero browser console errors.

## 6. Root cause of Code Quality 88

The previous score was not caused by a missing feature. The limiting factors were:

1. **Oversized component:** `LocationSearch.tsx` mixed state, provider calls, geolocation, debouncing and rendering.
2. **Monolithic context:** profile and air-quality state shared one provider, so profile changes could re-render reading consumers.
3. **Unchecked casts:** profile select handlers trusted raw DOM strings.
4. **Unproven API success:** successful payloads were cast to expected TypeScript types without runtime validation.
5. **Duplicated defaults:** assistant context normalization was repeated across server routes.
6. **Impure clocks:** `new Date()` was hidden inside deterministic fallback logic, making window tests fragile.
7. **Model-specific AI config:** Gemini 3 settings were written as if every custom model accepted them.
8. **Log hygiene:** internal 500 logs copied provider/error messages that could include request text.

Each item was fixed directly; see §7 and §8.

## 7. Final-cycle code changes

- Split `AppContext` into narrow providers/hooks and migrated all 11 consuming pages/components.
- Extracted `useLocationSearch` and reduced `LocationSearch` to rendering; stale reverse-geocode notices are cleared on the next selection.
- Added validated `readOption()` and centralized profile/commute/activity/budget options.
- Restored the original user-facing budget-select labels while keeping compact chip labels separate via `BUDGET_SHORT_LABEL`.
- Made `deterministicAdvice`, `findBestWindow`, `findBestWindowText` and `GeminiService.advise` accept an injected clock.
- Added one `askedAt` timestamp in the assistant page for both the request context and its fallback.
- Added server-side `normalizeAssistantContext()` shared by `/api/assistant` and `/api/guidance`.
- Added query-name to the AQI cache key so two places sharing coordinates cannot collide.
- Added configurable `ErrorPanel` title/detail and specific assistant error copy.
- Made Insights filters and sorting null-safe with typed predicates.
- Renamed the misleading `useCurrentLocation` callback to `locateUser`.
- Made Gemini generation config model-aware: Gemini 3 uses minimal thinking and no deprecated `temperature`; older custom models use `temperature`.

## 8. API contracts, typed errors and AI integration

`shared/apiSchemas.ts` now validates health, places, reverse geocode, air quality, assistant advice and daily plan responses. `src/lib/api.ts` parses with `safeParse`, preserves `ApiError` status/details semantics, handles both timeout exception names and sets JSON headers only when a body exists.

These Zod object schemas intentionally strip undeclared fields. That is a deliberate strict contract: any new server response field must be added explicitly to `shared/apiSchemas.ts`. This behavior is documented in the audit rather than silently widened with `.passthrough()`.

Gemini remains server-only. The default model is `gemini-3.5-flash-lite`; the key is read from the server environment, never from `src/`. Structured JSON is schema-validated, malformed or failed responses fall back to labelled deterministic guidance, and prompt data is delimited/escaped. The default Gemini 3 path uses `maxOutputTokens: 2048` and `thinkingConfig.thinkingLevel: "minimal"`; non-Gemini-3 models use `temperature: 0.35`.

## 9. Security review

- No secret is present in tracked source; `.env` and `.env.local` are ignored and were never printed or archived.
- `.env.example` contains variable names and placeholders only.
- CORS allowlist, Helmet, disabled `x-powered-by`, request validation and timeouts are unchanged.
- General `/api` and assistant rate limits remain enabled by default.
- Server 500 logs now include only method, route path and error class; request text and provider messages are not copied.
- Browser response validation prevents malformed successful payloads from reaching UI state.
- Structured AI output is validated before display, and deterministic rules remain authoritative for AQI bands.

## 10. Efficiency and runtime behavior

Profile state is now isolated from air-quality state. A regression test confirms that changing a household preference does not re-render an air-quality consumer. The existing bounded FIFO cache and in-flight deduplication are preserved, and the cache key now includes a normalized location label.

The production build is code-split into chart, motion and chart-vendor chunks. The Vite build completed successfully with no application warnings; only two non-blocking Rollup annotation notices from Zod internals were reported.

## 11. Testing

The suite is `85` tests across `13` files and passes end to end. It covers domain/AQI boundaries, deterministic advice and windows, planner, alerts, indoor guidance, dashboard states, assistant behavior, profile validation, location search and keyboard selection, navigation, API routes, rate limiting, cache/stale behavior, provider transformation, Gemini parsing/fallbacks, response-schema validation, contextual isolation, injected clocks and sanitized logging.

New tests are behavior-focused rather than count-padding:

- API response-schema rejection and error-detail narrowing.
- Profile changes not re-rendering air-quality consumers.
- Assistant context built from one injected clock and bounded to six turns.
- Deterministic windows using an injected clock.
- Reverse-geocode notice clearing.
- Gemini model-aware generation config.
- Server clock threading and sanitized 500 logging.
- Null-safe Insights filtering and location-search notice behavior.

No coverage dependency was added and no coverage percentage is claimed. Recharts emits harmless zero-size warnings in jsdom because CSS is disabled in that environment; tests still pass and browser route checks confirm real rendering.

## 12. Accessibility

The interface targets WCAG 2.2 AA. It retains skip links, one `h1` per page, named landmarks, labelled inputs, accessible status/error regions, hidden decorative icons, screen-reader chart tables, visible focus rings, reduced-motion support, a keyboard-operable city combobox and a focus-managed mobile menu.

Live practical checks on all nine routes recorded:

| Check | Result |
| --- | --- |
| `h1` count | 1 per route |
| `main` landmark | 1 per route |
| Named navigation landmarks | 3 per route |
| Skip link present | yes on all routes |
| Console errors | 0 on all routes |
| Keyboard skip-link activation | first `Tab` focused “Skip to main content”; `Enter` set `#main-content`, focused `<main id="main-content">`, and moved the viewport |

No automated axe or jsx-a11y checks are configured, and CSS is disabled in jsdom, so no conformance percentage is claimed. Known minor gaps remain documented in `docs/CODE_QUALITY_AUDIT.md`.

## 13. Dependencies and configuration

- `npm audit --omit=dev --audit-level=high` passes: no high or critical advisory.
- Two moderate `react-router` advisories remain (`GHSA-wrjc-x8rr-h8h6`, `GHSA-337j-9hxr-rhxg`); the fix requires a breaking `react-router-dom@7.18.7` upgrade and was intentionally deferred.
- Node 22 tooling is used locally and in CI.
- `.env.example` documents `GEMINI_MODEL` behavior without secrets.
- README was corrected for model-aware Gemini behavior, response validation, sanitized logs, testing scope, demo-video status and final-report reference.
- `docs/CODE_QUALITY_AUDIT.md` now separates historical Attempt 2 facts from the final cycle and documents strict schema behavior.

## 14. Repository and deployment hygiene

- GitHub repository `abbujani/AIRWISE-AI` is public.
- Source-controlled/intended files total `69` files and `512,934` bytes (`0.489 MiB`), well below the 10 MB limit.
- `node_modules/`, `dist/`, `dist-server/`, `.env`, `.env.*` (except `.env.example`), `coverage/`, caches and `.vercel` are ignored. `git check-ignore` confirmed `.env`, `.env.local`, generated output and `.vercel`.
- `git diff --check` found no whitespace errors; only LF→CRLF working-copy warnings on Windows, with no substantive issue.
- Deployment config remains valid: `vercel.json` builds `dist/`, includes `dist-server/**` in `api/index.js`, and rewrites `/api/:path*` to `/api/index`.
- The live deployment at `https://airwise-ai-five.vercel.app` responded `{"status":"ok","aiConfigured":true}` from `/api/health`, and `/api/aqi` returned live provider data.
- The last CI run for commit `5a235e0` was `46295148323` and completed successfully.
- The live deployment still reflects the previously pushed commit; final-cycle changes are not live.
- No demo-video URL is present in the repository or README. A link must be added before submission if the platform requires one.
- Rotate the Gemini API key after the hackathon, as previously decided.

## 15. Verification summary and approval boundary

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass, zero warnings |
| `npm test` | Pass, 85/85 tests in 13 files |
| `npm run build` | Pass; Vite client build plus server TypeScript compile |
| `npm audit --omit=dev --audit-level=high` | Pass; two known moderate advisories remain |
| `git diff --check` | No whitespace errors; Windows CRLF notices only |
| Secret scan of tracked source | No key patterns found |
| Live routes | 9/9 render with expected landmarks and no console errors |
| Live `/api/health` | `status: ok`, `aiConfigured: true` |
| Keyboard check | Skip link works with `Tab` + `Enter` |
| Repository size | 0.471 MiB intended files, below 10 MB |
| Public repository | Confirmed |
| CI status on `5a235e0` | Verify run succeeded |

This report records actual work and evidence only. It does not assign a new score, guarantee `98%`, claim automated WCAG conformance, or claim generated coverage. Work stops here: push, deployment and Hack2Skill submission require explicit approval.
