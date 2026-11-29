# AirWise AI — Code Quality Audit and Final Improvement Cycle

This file preserves the historical Attempt 2 audit record and adds the final low-risk hardening cycle performed after commit `5a235e0`. The current final-cycle changes are uncommitted; no push, deployment or submission was performed in this cycle.

## Final cycle at a glance

- The remaining Code Quality 88 was structural, not a missing feature: an oversized location-search component, one monolithic context, unchecked DOM-string casts, successful API payloads cast without runtime validation, duplicated server context defaults, impure clock use, and Gemini settings written for the default model only.
- The final cycle split `AppContext` into profile/air-quality providers with narrow hooks, extracted `useLocationSearch` and `profileOptions`, added shared Zod response contracts, injected clocks through planning/Gemini/routes, normalized assistant context server-side, sanitized server logging, separated compact budget labels from full select labels, and made Gemini generation config model-aware.
- Strict Zod response schemas intentionally drop undeclared fields. Future server response fields must be added explicitly to `shared/apiSchemas.ts`; this is a deliberate contract, not an accidental narrowing.
- Verification results, dependency status and deployment readiness are recorded in `docs/FINAL_ENGINEERING_REPORT.md`. No new evaluation score is claimed here.

## Historical Attempt 2 baseline

Baseline: commit `5612a95`, clean working tree, deployed production `airwise-o9bdvq95e`.

This section consolidates three read-only audit passes completed before that refactor:

1. Direct repository/source audit that produced the initial prioritised report.
2. Deep server + shared-domain audit (routes, validation, services, cache, prompt, domain helpers).
3. Deep client + tests + accessibility + README audit (11 test files / 47 cases at that baseline, every page/component touched by the challenge flows, docs and CI).

The first report was written **before any Attempt 2 code change**. The later verified push was commit `5a235e0`; the final-cycle work described above is separate and remains in the working tree.

## Baseline verification already observed

- `npm run verify`, `npm run lint` and `npm run build` were green at baseline.
- 47 tests across 11 files passed at baseline.
- `npm audit --omit=dev --audit-level=high` passed; two moderate `react-router-dom` advisories remain and are tracked as debt.
- Coverage is **not configured** (`vite.config.ts:35-43`; no `@vitest/coverage-v8`). No coverage percentage is measured or claimed.
- Live production checks were healthy: `/api/health`, `/api/aqi`, `/api/places`, `/api/reverse-geocode`, `/api/assistant`, malformed JSON 400, and a browser flow that selected Maharashtra → Pune and showed Pune/AQI 122.

## What is already strong

- Strict TypeScript (`strict`, `noUnusedLocals`, `noUncheckedIndexedAccess`) plus zero-warning ESLint.
- A shared domain layer (`shared/aqi.ts`, `shared/planning.ts`, `shared/types.ts`) keeps browser and server advice consistent.
- `AppContext` centralises loading/error/refresh state and cancels stale responses with a request id.
- Server owns the Gemini key; zod validation, CORS allowlist, rate limits, Helmet and a TTL cache are in place.
- Provider failures return explicitly unavailable data (`live: false`); no example readings are invented.
- Charts expose screen-reader-only data tables; skip link, landmarks, labelled controls and reduced-motion CSS exist.
- Existing tests cover critical flows rather than only implementation details, including the no-fabricated-data invariant.

## Prioritised findings and disposition

Status legend: **Fixed** = changed in the working tree and covered by verification/tests where practical; **Partially fixed** = material improvement with documented debt; **Deferred** = deliberately not changed in this low-risk pass.

### P0 — Correctness, security and reviewer confidence

| # | Finding | Evidence (baseline) | Risk | Disposition |
|---|---------|---------------------|------|-------------|
| 1 | Fallback advice constructs a fake `AirQualityData` and fake `FamilyProfile` only to reuse two functions; domain module mixes AQI/windows, indoor tips, planning, alerts and assistant text with deeply nested ternaries. | `shared/planning.ts:35-82`, `126-232`, `234-321`, `323-395`, `397-542`; nested ternaries at `245-287`, `446-497` | Wrong coupling, inconsistent recommendations, reviewer fatigue | **Fixed:** narrowed inputs to `aqi`, `pm2_5` and `activityTime`; extracted named helper functions for plan blocks/commute/activity; kept public API and deterministic wording stable. |
| 2 | Daily aggregation recomputes maxima twice and filters once per day inline in the provider client; not directly testable. | `server/src/services/openMeteo.ts:130-163` | O(days × hours) work, duplicated expressions | **Fixed:** exported pure `buildDailySummaries(hourly)` with one O(hours) grouping pass; added direct tests. |
| 3 | Provider HTTP plumbing (URL, fetch, timeout, JSON, `response.ok`) duplicated in Open-Meteo and reverse geocode. | `server/src/services/openMeteo.ts:74-81`, `server/src/services/reverseGeocode.ts:28-34` | Divergent timeout/error behaviour | **Fixed:** added `server/src/http.ts` with `fetchJson` and `parseProviderPayload`; both services now use it. |
| 4 | Text sanitising duplicated with slightly different limits in validation and Gemini. | `server/src/validation.ts:3-13`, `server/src/services/gemini.ts:36-44` | Inconsistent validation as rules evolve | **Fixed:** added `server/src/text.ts` (`cleanText`, `cleanedText`, `optionalCleanedText`) and reused it in both services and validation. |
| 5 | `RATE_LIMIT_ENABLED` default contradicted docs: `z.enum(...).optional().transform(v => v === 'true')` yields `false` when unset; production startup then throws. | `server/src/config.ts:3`, `:24`, `:40-42`; `README.md:106`; `.env.example:23` | Production refuses to start unless operators set the flag; docs wrong | **Fixed:** `.default('true')` before transform; config tests assert the unset production case. |
| 6 | CORS denial used `callback(new Error(...))`, so a disallowed browser origin received safe-but-wrong `500` instead of `403`. | `server/src/app.ts:78-88` | Incorrect status; prior live evidence showed `500 {"error":"Request could not be completed"}` | **Fixed:** explicit `StatusError(403)` and central error handler mapping to `Origin not allowed`; regression test added. |
| 7 | Provider `ZodError` was caught by the client-error branch, returning `400 Invalid request` for upstream schema drift. | `server/src/app.ts:34-54`, provider schemas | Misleading client error; hides provider incidents | **Fixed:** `parseProviderPayload` converts schema failures into internal errors; test asserts `500` + generic message. |
| 8 | AQI fallback could use the oldest hourly/future hour and could mark stale cached data as `live: true`; repeated refresh failures grew `notes` without bound. | `server/src/services/openMeteo.ts:130-163`, `server/src/app.ts:165-185` | Misleading timestamp/liveness, response growth | **Fixed:** newest sample at/before the provider current time (or injected clock), no future hours; cached fallback preserves `live`, sets `stale: true`, caps notes at 10. Tests added. |
| 9 | Empty coordinate query parameters coerced to valid `(0, 0)`; provider strings were only loosely constrained. | `server/src/validation.ts` pre-fix | Wrong-location readings, prompt/context pollution | **Fixed:** blank-to-undefined preprocess for lat/lon query schemas; bounded/cleaned location, profile, history and provider strings. Regression test added. |
| 10 | Prompt mixed instructions and untrusted conversation text without explicit data delimiters or escaping. | `server/src/services/gemini.ts:63-73` | Prompt-injection surface via city name, member label or question | **Fixed:** `<airwise-data>` envelope, explicit “data, not instructions” framing, control-character removal and `<`/`>` escaping via `asData`; `buildPrompt` is directly testable. |
| 11 | Location search was not keyboard-operable per APG: no Arrow/Home/End, no `aria-activedescendant`, `aria-controls` pointed at a wrapper, option buttons nested in `role="option"` list items, `aria-selected` hardcoded false. Search failures were rendered as “no matches”. | `src/components/LocationSearch.tsx:125-136`, `:168-188`; tests/a11y audit | Blocks worldwide search for keyboard/AT users (WCAG 1.3.1, 2.1.1, 4.1.2) | **Fixed:** roving active index, Arrow/Home/End/Enter/Escape, option IDs, `aria-controls={listId}`, real `aria-selected`, separate search-error messaging, ≥32px icon buttons. |
| 12 | Cache was unbounded and cache/stale/refresh behaviour was essentially untested. | `server/src/cache.ts:13-38`; `tests/server/api.test.ts:59-65`, `:126-140`; `README.md:33`, `:57` | Memory growth under varied locations; stale regressions unnoticed | **Fixed:** FIFO `maxEntries = 500` eviction; tests for refresh bypass, stale-while-error, liveness preservation and note cap. |

### P1 — Maintainability, accessibility and test depth

| # | Finding | Evidence (baseline) | Risk | Disposition |
|---|---------|---------------------|------|-------------|
| 13 | Assistant history dropped every user turn because it filtered on `Boolean(message.advice)`. | `src/pages/Assistant.tsx:24-33` | Gemini lost conversational context; deterministic fallback saw partial history | **Fixed:** history now sends all recent `{role, text}` turns; ID generation made stable. |
| 14 | Client API cast successful payloads to `T` without narrowing; timeout handling checked only one `DOMException` name. | `src/lib/api.ts` (pre-fix) | Malformed shapes reach UI; inconsistent timeout message | **Fixed:** `unknown` parse, explicit `ErrorEnvelope` narrowing, `ApiError` with status/details, both `TimeoutError`/`AbortError`, non-JSON safe fallback. Final cycle replaced the remaining `as T` return with shared Zod response contracts and direct client tests. |
| 15 | Context value changed identity on every render because `defaultProfile()`, theme detection, `toggleTheme` and callbacks were recreated. | `src/context/AppContext.tsx` | Avoidable re-renders across all pages | **Fixed:** stable module-level initial profile/theme and `useCallback` toggle removed from memo dependencies. |
| 16 | AQI bands duplicated in `AqiOverview`, `Dashboard` and `About`; assistant showed `0 AQI` when `aqi` was `null`. | `src/components/AqiOverview.tsx:6-11`, `src/pages/Dashboard.tsx`, `src/pages/About.tsx:7-14`, `src/pages/Assistant.tsx` | Band drift and fabricated zero | **Fixed:** single `AQI_BANDS` export from `shared/aqi.ts`; all three consumers reuse it; Assistant says `AQI unavailable`. |
| 17 | Dashboard derived `findBestWindow` twice per render. | `src/pages/Dashboard.tsx:56`, `:96` | Redundant computation | **Fixed:** one `useMemo`, null-safe fallback label. |
| 18 | Profile “saved” timer had no cleanup and stacked on repeated changes. | `src/pages/Profile.tsx:14-18` | Flicker and post-unmount update | **Fixed:** single `savedTick` effect with `clearTimeout`. |
| 19 | Alert defaults duplicated in `defaultProfile()` and `findBestWindowText()`. | `shared/planning.ts:506-520`, `:532-540` | Default drift | **Fixed:** `defaultAlertPreferences()` reused. |
| 20 | Contrast failures: placeholder `muted/70`, `text-white/70` on brand, amber PM2.5 chart line, unchecked toggle track. | `src/index.css:70`, `src/pages/Dashboard.tsx:54`, `src/pages/Planner.tsx:52`, `src/components/charts.tsx:106`, `src/components/ui.tsx:120` | WCAG 1.4.3 / 1.4.11 | **Fixed:** full-opacity placeholder, `text-white/90`, darker `#b45309` line, bordered toggle track with coloured knob. |
| 21 | Mobile nav shortened accessible names to “AI”/“Daily”; mobile menu referenced a node that was unmounted when closed, had no Escape/focus restore; skip-link target was not focusable. | `src/components/Layout.tsx:90`, `:119-130`, `:133`, `:149` | WCAG 2.4.3, 2.4.4, 4.1.2 | **Fixed:** full `aria-label` on mobile links, `tabIndex={-1}` on `main`, always-mounted `hidden` menu, first-link focus on open, Escape close and focus restore to the toggle. Navigation test added. |
| 22 | `aria-label` was applied to a `<p>` (prohibited for the paragraph role); AQI range and pollutant units were tooltip/visual-only; conversation `aria-live` wrapped all messages. | `src/components/AqiOverview.tsx:29`, `:33-36`, `:102-105`; `src/pages/Assistant.tsx:137`, `:184` | Inconsistent AT output, possible full re-announcements | **Fixed:** sr-only AQI value, range text and pollutant units; assistant uses one dedicated status live region. |
| 23 | Reduced motion was CSS-only; Framer Motion animations on Landing ignored it. | `src/index.css:93-100`; `src/pages/Landing.tsx:48`, `:73` | Inconsistent user preference handling | **Fixed:** app wrapped in `<MotionConfig reducedMotion="user">`. |
| 24 | Select-option lists and cast-on-change handlers repeated across Planner/Profile/Indoor; Insights had its own raw refresh button and error text. | `src/pages/Planner.tsx`, `src/pages/Profile.tsx`, `src/pages/Indoor.tsx`, `src/pages/Insights.tsx` (pre-fix) | Copy/paste drift, inconsistent busy/error states | **Fixed:** shared `ErrorPanel`, `RefreshCw` spinner and disabled busy state in Insights; final cycle centralized validated select options in `src/lib/profileOptions.ts` and migrated Profile/Planner/Indoor to `readOption()`. A generic `SelectField` component was still deferred to avoid churn in stable form markup. |
| 25 | Alert defaults, AQI thresholds and hardcoded PM2.5/spike values were documented as “all configurable”; README also overstated typecheck scope, Gemini input minimality and test breadth. | `README.md:43`, `:57`, `:136`, `:140`, `:143-152`; `shared/planning.ts:101`, `:352`, `:370` | Documentation inaccuracy | **Fixed:** About uses `AQI_BANDS`; README now states the real Gemini inputs, configurable-vs-fixed thresholds, typecheck/build scope, stale-cache semantics, `test:watch`, CI/audit status and an accessibility statement. |
| 26 | Test gaps/critical weak assertions: fixed fixture timestamps exercised only fallback paths; no typed Assistant submission/clear/no-data tests; no Profile whitespace/12-member/Enter/reset/persistence tests; planner preference test did not assert plan output; domain boundaries omitted 100/101 and 200/201; `/api/guidance`, CORS/cache/stale, chart/no-data and keyboard search states untested. | `tests/fixtures.ts:27`, `:41-42`; `tests/client/Assistant.test.tsx:68-73`; `tests/client/Profile.test.tsx:9-48`; `tests/client/Pages.test.tsx:32-42`; `tests/client/domain.test.ts:14`; `tests/server/api.test.ts:56`, `:142-159` | False confidence in claimed behaviours | **Fixed for the high-value paths:** server config/CORS/cache/stale/provider-drift/guidance, pure daily summaries, prompt delimiting, observation selection, domain boundaries, typed assistant history, unavailable AQI, profile validation/persistence, planner output, location errors/keyboard and mobile-menu focus. Helmet/413, chart empty states and exhaustive fixture-clock tests remain debt; no coverage percentage claimed. |

### P2 — Watch list / deliberately deferred

| # | Finding | Evidence | Assessment |
|---|---------|----------|------------|
| 27 | `POLLUTANT_FIELDS` identity map duplicated `POLLUTANTS`. | `server/src/services/openMeteo.ts:50-56` | Removed while refactoring normalization. |
| 28 | Chart tooltip style repeated in two charts. | `src/components/charts.tsx:75-77`, `:102-104` | Cosmetic; no abstraction added for two literals. |
| 29 | Navigation test asserts an exact ordered href list. | `tests/client/Navigation.test.tsx:25-34` | Brittle to benign nav additions; deferred. |
| 30 | Rate-limit test hardcodes 21 requests but does not assert 429 body/headers. | `tests/server/api.test.ts:142-155` | Deferred; existing 429 status assertion retained. |
| 31 | Numbered lists duplicate screen-reader numbering; `ErrorPanel` used for non-error hints in Assistant sidebar. | `src/pages/Indoor.tsx:112-117`, `src/pages/Landing.tsx:133-145`, `src/pages/Assistant.tsx:121`, `:242` | Low impact; one sidebar hint was converted to a plain paragraph; list numbering remains debt. |
| 32 | Test harness leaks: `documentElement.className` not reset; `matchMedia` permanently `matches:false`; CSS disabled, so dark/responsive paths untested. Geolocation mock restoration was also missing. | `tests/client/setup.ts:4-16`, `:26-30`; `tests/client/LocationSearch.test.tsx`; `vite.config.ts:40` | **Partially fixed:** `LocationSearch` tests now restore the original geolocation API in `afterEach`; document class reset, `matchMedia` isolation and CSS-enabled visual tests remain debt. |
| 33 | No automated axe/jsx-a11y checks and no accessibility statement in README. | repository-wide | **Partially fixed:** README now has an explicit accessibility statement naming supported behaviours and remaining gaps; no automated axe/jsx-a11y score is claimed. Practical keyboard/route checks are recorded manually. |
| 34 | `verify` runs typecheck twice because `build` includes it. | `package.json:11`, `:17` | Harmless duplication; no script change to avoid CI churn. |

## Explicitly not planned

- No architecture rewrite, router/state/dependency replacement or new runtime dependency.
- No coverage dependency or percentage claim without an explicit target.
- No superficial feature additions; all nine challenge pages remain functionally intact.
- Attempt 2 did not change the Gemini model, cache keys, rate-limit thresholds, security posture, semantic version or deployment config. The final cycle changed the Gemini request shape for model compatibility and the AQI cache key only to prevent location-label collisions; thresholds and deployment config are unchanged.
- No commit, push, deploy or hackathon submission in the final cycle without explicit approval.

## Verification gate

Every Attempt 2 change must keep these green before the final report:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test`
4. `npm run build`
5. `npm audit --omit=dev --audit-level=high`
6. `git diff` contains only intended files
7. Practical browser/API checks confirm no deployed-behaviour regression

## Practical checks recorded during Attempt 2

- Live production routes `/`, `/dashboard`, `/assistant`, `/planner`, `/indoor`, `/insights`, `/alerts`, `/profile` and `/about` all loaded in the in-app browser with exactly one `<h1>`, a `<main>` landmark, a named navigation landmark and no console errors.
- The live Dashboard rendered real provider data (Delhi, US AQI 228 at the time of the check), exposed screen-reader-only hourly and daily data tables, and showed a source link and observation timestamp.
- The default local Vite server bound only to loopback, which the browser host could not reach. A LAN-hosted instance (`10.181.76.155:5174`) exposed the Attempt 2 working tree directly and was used for the following checks.
- All nine Attempt 2 routes loaded with exactly one `<h1>`, a `<main>` landmark, a named navigation landmark and no console errors.
- Mobile menu: opening moved focus to the first menu link (`Dashboard`), the menu exposed `aria-expanded="true"`, Escape hid it and returned focus to the toggle.
- Skip link: first DOM focusable element, `href="#main-content"`; activating it moved focus to `<main tabindex="-1">` and set the hash.
- City search: typing `Pune` opened the `aria-controls`-linked listbox with eight provider results; the first option was `aria-selected="true"` and `aria-activedescendant` tracked it. ArrowDown moved selection to the second option, Enter collapsed the listbox and updated the footer/placeholder to Pune with no fabricated value.
- No deployed production change was made; production remains on commit `5612a95`, deployment `airwise-o9bdvq95e`.
