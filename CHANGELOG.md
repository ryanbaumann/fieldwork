# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

- **Labs-wide dependency upgrades, UI/UX simplification, agent experience polish, and mobile optimization (`demos/{real-world-reasoning-agent,infographic-agent,hairstyle-ai-studio,strava-explorer,aqi-map,isochrones,voice-studio}`)**:
  - **Latest Dependency Upgrades (Public npm Registry)**: Upgraded all 7 Labs demos to latest releases (`vite` `8.4.4`, `typescript` `7.1.2`, `lucide-react` `1.94.0`, `@google/genai` `3.12.0`, `@types/react` `19.3.4`, `terra-draw` `1.41.0`, `jsdom` `31.3.0`, `@fontsource-variable/inter` `5.3.2`, `playwright-core` & `@playwright/test` `1.66.1`) with verified `https://registry.npmjs.org/` lockfiles and zero blocking `scripts/ci-audit.mjs` advisories.
  - **Atlas (`demos/real-world-reasoning-agent`)**: Unified `← Fieldwork` into a 4-item `<header class="atlas-statusbar">` plus an accessible `···` menu (eliminating mobile header overlap and raw coordinate noise); connected Explorer results into `CopilotEngine` follow-up turns (`src/explorer/context.ts`) and fixed `PlaceCard` `"Ask about this"` prompts; inverted Explorer layout to lead with the concise verdict first, deduplicated `ActiveWorkPanel` vs `ProgressStatus` and `"Open as Maps List"` actions, and gated the quietness caveat on quietness queries; simplified `RecipePicker` to 6 choices with city-aware starters; unlocked `MissionHeader` controls on mobile (`<1024px`); fixed `EnvironmentScrubber` light-mode contrast and WCAG AA button contrast (`#2563eb`/`#ffffff`); added pointer-draggable mobile bottom sheets, `useModalFocusTrap` across secondary dialogs, `isSafeHref` guards on Place URLs, dark-host Places UI Kit tokens in `ClaimLens`, and restored `:focus-visible` outlines (`76/76` test files, `607/607` tests).
  - **Infographic Agent (`demos/infographic-agent`)**: Moved `Generate` above the fold on desktop and into a sticky safe-area bar on mobile by collapsing Aspect ratio, Image model (`Fast`/`Studio`), and Custom instructions into an `Options` disclosure; replaced truncated starters with 4 concise chips; added `AbortController` cancellation, live Stage 1 plan preview while Stage 2 renders, and non-destructive inline refinement (keeping `ResultView` visible and storing `refinementNote` separately); added light/dark CSS tokens, removed external Google Fonts and inline hex colors, fixed mobile badge/dot hiding, and added `10/10` unit tests.
  - **Hairstyle AI Studio (`demos/hairstyle-ai-studio`)**: Replaced AI-purple/indigo glow, fake macOS window chrome, and broken `"Video URL"` controls with a calm light/dark slate + blue palette; added 3 one-tap local sample portraits on Step 1 and clickable drag-and-drop upload; fixed mobile sticky CTA overlap and `LoadingView` clipping; removed centered `"Try Vibe"` overlays obstructing preset photos; added inline refinement progress, `Original`/`Generated` compare toggle, roving-tabindex `RefinementTools`, fixed `SalonBriefModal` `.no-print` print bug, and expanded unit contract tests (`18/18`).
  - **Strava 3D Explorer (`demos/strava-explorer`)**: Auto-loaded `Alpine Ride` immediately on first paint (replacing the auth wall with a compact `Connect Strava` control while preserving OAuth & API CSP contracts); hid Strava-only date/count/search/Logout filters in demo mode; elevated Tour Player above stats/filters with `Speed` + `Close`/`Scenic`/`Overhead` presets aligned to `followCamera.js`; guarded Maps 3D fallback `.toJSON()`/elevation calls so route stats and elevation chart render cleanly when Maps 3D fails; fixed slider track rendering, global `Space` keyguard, opaque mobile `peek` sheet, blue accent, and avatar URL validation (`55/55` tests, 0 ESLint errors).
  - **Air Quality Map (`demos/aqi-map`)**: Preloaded San Francisco conditions on first paint with 1-tap city starter chips (`San Francisco`, `Los Angeles`, `New York`); fixed `readableTextColor()` to true WCAG relative luminance (`#00e400` -> `11:1` dark ink); synced layer switching (`US AQI` | `PM2.5` | `Universal` segmented control); added `ControlPosition` safe `importLibrary('core')` loading, `window.gm_authFailure` themed fallback, light/dark tokens, and a compact opaque mobile bottom sheet (`4/4` tests).
  - **Meet in the Middle (`demos/isochrones`)**: Added 1-tap starter pairs (`Mission ↔ Oakland`, `SoMa ↔ Marina`); cached isochrone polygons across `Meet for` category switches and prevented accidental map taps from wiping results; upgraded `Meet for` and `Travel by` to 1-tap segmented chips with inline `Live traffic` on `Drive`; fixed `ControlPosition` safe `importLibrary('core')` loading, duplicate desktop `← Fieldwork` pill, duplicate error banners, and compact opaque mobile bottom sheet (`10/10` tests).
  - **Voice & Editorial Studio (`demos/voice-studio`)**: Made `Compare` genuinely blind until vote/reveal with canonical model score tracking; preloaded and expanded deterministic `Cleanup` rules with inline removed/flagged buzzword feedback and fixed numbered-list sentence splitting; added an inline SVG validation-loss convergence curve from `lossHistory` and stacked mobile cards on `Runs` (eliminating `390px` mid-word table clipping); added full light/dark tokens and WAI-ARIA tablist keyboard navigation.

- **Labs-wide Gemini Helium (`gemini-helium`) upgrade (`gateway/lib/*`, `demos/{real-world-reasoning-agent,infographic-agent,hairstyle-ai-studio}`, `.agents/skills/infographic-agent`)**:
  - Upgraded default Gemini text/multimodal model routing from `gemini-4-hydrogen` to `gemini-helium` across `gateway/lib/{realWorldReasoning,infographicAgent,hairstyleAi,contactSpam}.js`, `demos/real-world-reasoning-agent` (`src/lib/config.ts`, `server/lib.mjs`, `src/shell/{AdminPanel,HowItsBuilt}.tsx`, `index.html`, `README.md`), `demos/infographic-agent` (`index.html`, `src/App.tsx`, `src/components/{Header,ResearchPlanView}.tsx`), `demos/hairstyle-ai-studio` (`AGENTS.md`, `README.md`, `.agents/skills/hairstyle-ai-studio/SKILL.md`), and `.agents/skills/infographic-agent` (`portable_infographic.py`, `SKILL.md`, `README.md`, `package.json`, `bin/infographic-agent.js`).
  - Updated `demos/real-world-reasoning-agent/src/lib/config.ts` (`getThinkingConfig`, `getChatThinkingConfig`), `src/state/store.ts`, `src/shell/AdminPanel.tsx`, and `gateway/lib/infographicAgent.js` so `gemini-helium` matches `thinkingLevel` guards (keeping `LOW` default latency, enabling opt-in `minimal` thinking on `gemini-helium`, and still coercing `minimal` to `LOW` on `gemini-4-*` fallback models) while retaining `gemini-4-hydrogen` in proxy allowlists and the Admin Panel A/B model selector.
  - Updated `.agents/skills/infographic-agent/portable_infographic.py` (`_omits_temperature`) to omit custom `temperature` on both `gemini-helium` and `gemini-4-*`, and updated gateway, demo, and Python skill test suites accordingly.

- **Security hardening, privacy hygiene, and automated secret/PII scanning (`gateway/`, `demos/`, `scripts/`, `SECURITY.md`, `docs/`, `.gitleaks.toml`, `.github/workflows/`)**:
  - Removed plaintext personal contact details, local user paths, and hardcoded OAuth allowlist defaults across repository docs, config templates, setup scripts, evaluation artifacts, and `gateway/lib/googleAuth.js` (now fails closed when `GOOGLE_OAUTH_ALLOWED_EMAIL` is unset; verified required in `.github/workflows/deploy.yml`).
  - Hardened production and standalone proxies (`gateway/lib/realWorldReasoning.js`, `demos/real-world-reasoning-agent/server/index.mjs`, `gateway/lib/isochrones.js`, `demos/isochrones/server.js`, `demos/strava-explorer/server/server.js`): rejected raw and percent-encoded dot-segments before URL normalization, validated canonical target paths against model/route allowlists, added `redirect: 'manual'` on key-bearing upstream fetches, allowlisted forwarded payloads and response headers, bounded rate-limit buckets, and hardened production CORS defaults.
  - Hardened IP resolution and CSRF checks (`gateway/lib/rateLimit.js`, `gateway/server.js`, `demos/strava-explorer/server/server.js`): trusted `X-Forwarded-For` only behind Cloud Run GFE (`chain.at(-1)`) or explicit `TRUST_PROXY=true`, and rejected `Origin: null` and unverified `x-forwarded-host` values.
  - Hardened local studio servers (`scripts/writer_app.mjs`, `scripts/review_app.mjs`): bound to `127.0.0.1`, removed wildcard CORS, enforced loopback `Origin` checks, added strict collection/slug path containment, blocked git flag injection, capped POST bodies, tightened inline diff tag allowlists, and checked `postMessage` origin/source.
  - Replaced `toast.innerHTML` message interpolation with `textContent` in `demos/strava-explorer/src/index.js`, removed obsolete client-secret documentation in `demos/strava-explorer/HOSTING.md`, and restricted client image uploads in `demos/hairstyle-ai-studio/app/utils/image.ts` to `image/jpeg`, `image/png`, and `image/webp`.
  - Added zero-dependency `scripts/scan-secrets-pii.mjs` (`npm run security:scan`, tested in `scripts/test/scan-secrets-pii.test.mjs`), centralized expanded secret/PII patterns in `scripts/lib/production-smoke.mjs` for `smoke.mjs`, `smoke-production.mjs`, and `scan-lab-artifacts.mjs`, tightened `.gitleaks.toml`, and wired automated secret/PII checks into `.github/workflows/ci.yml` and `.github/workflows/security-updates.yml`.

- **Bare-noun UI copy, hero/taste alignment, and compact shell/Notes-end chrome (`portfolio/`, `scripts/`, `.agents/skills/portfolio-design/`)**:
  - Updated `portfolio/content/site.json` (`headerBrand: "Fieldwork"`, `heroHeadline: "Applied AI, agents, and growth"`, `intro`, `description`, `positioning`, `answerEngineSummary`) and `scripts/social-cards.mjs` (`home.jpg`, `contact.jpg`, plus refreshed `portfolio/static/previews/fieldwork.{jpg,webp}`).
  - Replaced padded link/CTA/heading phrasing across `portfolio/build.mjs` and `portfolio/content/pages/{about,resume,contact,contact-success,subscribed,privacy}.md` with concrete bare nouns (`Resume`, `About`, `Contact`, `Notes`, `Work`, `All labs`, `Open →`, `Read →`, `Topic`, `Message`, `Send`) and removed redundant page eyebrows.
  - Simplified header, footer, and Notes end-of-page chrome in `portfolio/build.mjs` and `portfolio/style.css`: standardized primary nav on 5 reader links (`Notes · Work · Talks · Labs · About`) across desktop and mobile, trimmed the footer to `© <year> Ryan Baumann` plus 6 links (`Contact · Resume · GitHub · LinkedIn · RSS · Privacy`), merged the AI disclosure and text `Share` links into one `.article-footer` row, removed the duplicate bottom `← All notes` link, tightened `.subscribe`, and collapsed giscus `Comments` inside a native `<details class="comments-details">` element that loads `giscus.app/client.js` only on first open.
  - Updated `.agents/skills/portfolio-design/SKILL.md` and `portfolio-writing` to encode the bare-noun label rule and simplified shell/Notes-end contract; updated `portfolio/test/build.test.mjs`.

- **Applied AI & cross-industry solutions positioning, homepage card rebalance, and voice alignment (`portfolio/`, `apps.json`, `gateway/`, `scripts/`, `docs/PORTFOLIO_EVIDENCE_LEDGER.md`, `evals/contact-qualifier/`)**:
  - Updated site positioning in `portfolio/content/site.json`, `portfolio/build.mjs` (`SECTION_DESCRIPTIONS`, Schema.org `Person.knowsAbout`, homepage closing CTA, contact form intents), `portfolio/content/pages/{about,resume,contact}.md`, `README.md`, `portfolio/README.md`, and `docs/PORTFOLIO_EVIDENCE_LEDGER.md` to use `Head of DevRel · Google Maps Platform` and highlight 15+ years of software, product, and solutions engineering across applied AI workflows, manufacturing, financial services and insurance, logistics, and the public sector.
  - Updated `loadCollection()` in `portfolio/build.mjs` to break equal/empty `date` ties by ascending `meta.order` so dateless `work` entries sort deterministically across `/` and `/work/`; rebalanced `portfolio/content/work/*.md` orders to feature `Code Assist MCP`, `Agentic Eval Suite`, and `Intelligent Product Essentials` on the homepage, and reordered `apps.json` so `Labs` leads with `Atlas: Real-World Reasoning Agent`, `Infographic Agent`, `Hairstyle AI Studio`, and `Strava 3D Explorer`.
  - Added `'Applied AI or engineering discussion'` alongside `'Developer platform discussion'` in `gateway/server.js` (`CONTACT_INTENTS`), updated `portfolio/test/build.test.mjs`, `gateway/test/server.test.js`, and `evals/contact-qualifier/rubrics.v1.json`, refreshed `portfolio/static/previews/fieldwork.{jpg,webp}`, and regenerated `portfolio/static/social/{home,about,resume,contact,work-intelligent-product-essentials,code-assist-video}.jpg` via `scripts/social-cards.mjs`.
  - Extended `scripts/lib/content-rules.mjs` (and `scripts/test/check-content.test.mjs`) to exempt `solutions leader` / `solutions leadership` alongside existing formal solutions titles while keeping bare `solution`/`solutions` blocked, and aligned `~/.gemini/config/skills/portfolio-writing/SKILL.md`, `scripts/local_gemma.py`, and `scripts/ryan_voice.py` to applied-AI and operational workflow framing.

- **Daily security job no-op rollback, automatic audit-exception pruning, and PAT guidance (`scripts/auto-update-security-deps.mjs`, `scripts/test/auto-update-security-deps.test.mjs`, `.github/workflows/security-updates.yml`)**:
  - Updated `scripts/auto-update-security-deps.mjs` to roll back `npm audit fix` lockfile metadata churn whenever zero vulnerabilities are resolved or package verification fails, honor active unpatched exceptions from `.github/audit-exceptions.json` when computing `excusedAfter` / `unexcusedAfter` exit codes, and automatically prune `.github/audit-exceptions.json` entries in `--fix` mode once no lockfile target matches them.
  - Updated `.github/workflows/security-updates.yml` to run `scripts/ci-audit.mjs` on modified packages during pre-PR verification, format commit messages for pruned exceptions, emit an explicit `SECURITY_UPDATES_TOKEN` error when `gh pr create` lacks PAT permissions, and deleted the stale `origin/chore/auto-security-updates` no-op branch.

- **Strava 64-bit Activity & Athlete identifier (`id_str` / `id`) migration (`demos/strava-explorer/`, `gateway/lib/strava.js`, `gateway/test/strava.test.js`)**:
  - Added lossless `parseStravaJson` parsing (`JSON.parse` reviver `context.source`) in `demos/strava-explorer/src/strava.js`, `demos/strava-explorer/server/broker.js`, and `gateway/lib/strava.js`, using `JSON.rawJSON` in both OAuth token brokers so unsafe 64-bit `id` integers serialize intact alongside populated `id_str` strings.
  - Added `normalizeEntityId` / `getActivityId` / `getAthleteId` helpers preferring `id_str` in `demos/strava-explorer/src/strava.js`, URL-encoded `/activities/:id` API calls, normalized legacy `localStorage` integer `athlete.id` entries, and preserved `athlete.id_str` across token refreshes.
  - Updated `demos/strava-explorer/src/index.js`, `urlState.js` (`normalizeActivityIdParam` regex validation), `demoData.js`, and `activityIcons.js` to store and compare canonical string IDs with strict `===` / `!==` equality instead of coercive `==` / `!=`.
  - Documented the June 1, 2027 64-bit identifier migration in `demos/strava-explorer/HOSTING.md` and added unit regression tests across `demos/strava-explorer/test/{client,broker}.test.js` and `gateway/test/strava.test.js`.

- **Self-expiring CI audit exception for unpatched advisories (`scripts/ci-audit.mjs`, `.github/audit-exceptions.json`, `.github/workflows/ci.yml`, `scripts/test/ci-audit.test.mjs`)**:
  - Replaced the raw `npm audit --audit-level=moderate` step with `scripts/ci-audit.mjs`, which keeps the same moderate threshold but excuses an advisory listed in `.github/audit-exceptions.json` only while its GHSA ID, package, and vulnerable range match exactly, the exception has not expired, and the latest npm release is still inside the vulnerable range.
  - Added a single exception for `GHSA-fc5q-39xc-vjpf` (picomatch ReDoS, `<=4.0.7`, no patched release, expires 2027-02-17). picomatch reaches the demos only through vite, vitest, and tinyglobby at build and test time. The gate fails again automatically once a patched picomatch ships or the exception expires; any lookup or parse error fails closed.

- **Labs mobile layout, proxy security, and Explorer error-recovery hardening (`.gitignore`, `gateway/lib/realWorldReasoning.js`, `demos/{real-world-reasoning-agent,voice-studio,isochrones,strava-explorer,aqi-map}`)**:
  - **Mobile Viewport & Touch Targets**:
    - Wrapped `.loss-table` in `<div class="table-container">` (`overflow-x: auto; max-width: 100%`) in `demos/voice-studio/index.html` and `src/styles.css` to eliminate horizontal overflow on `375px` and `390px` viewports.
    - Scoped `.atlas-statusbar` desktop `160px` right padding inside `@media (min-width: 761px)`, set `.copilot-dock__input { min-width: 140px }`, tightened `.copilot-dock__composer` on mobile, and collapsed `.recipe-picker__name` below `480px` (`min-width: 44px`) in `demos/real-world-reasoning-agent/src/styles/global.css`.
    - Expanded `.panel-toggle` on mobile sheets to `min-height: 44px; min-width: 44px` in `demos/isochrones/src/styles.css`.
  - **Proxy Security & Place ID Canonicalization**:
    - Hardened `.gitignore` with `.env*` and `*.env*` patterns while preserving `!.env.template` and `!**/.env.template`.
    - Added credential (`!url.username && !url.password`) and HTTPS port (`!url.port || url.port === '443'`) checks to `isAllowedPhotoUrl` in `demos/strava-explorer/server/broker.js`.
    - Standardized `gateway/lib/realWorldReasoning.js` `/capabilities` (`405`), `/mcp` (`503`), `/gmp/*` (`503`), and `/ai/*` (`503`) keyless/allowance responses to emit structured JSON `{ error }` payloads via `sendJson`.
    - Normalized destination Place IDs in `demos/real-world-reasoning-agent/src/services/mapsGrounding.ts` (`computeRoute`) with `normalizePlaceId` and `isValidPlaceId` from `@/lib/mapsUrl`.
  - **Runtime Error Recovery & Subpath Build Defaults**:
    - Added `.catch` toast notifications and `.finally` `state.setRunning(false)` cleanup (guarded by `runGeneration === generation`) to `startExplorerJourney` and `changeExplorerTravelMode` in `demos/real-world-reasoning-agent/src/explorer/controller.ts`.
    - Added `.catch` fallback capability resolution via `resolveMissionMode` in `demos/real-world-reasoning-agent/src/shell/Landing.tsx` so network failures never leave preflight stuck in `checking`.
    - Defaulted `base` to `process.env.BASE_PATH || './'` in `demos/{aqi-map,isochrones,voice-studio}/vite.config.js` and scoped Vitest `test.include` to `['test/**/*.test.js']` in `demos/strava-explorer/vite.config.js`.

- **Labs-wide `LOW` thinking latency defaults, reliable Atlas getting-started queries, `Route.computeRoutes` waypoint fix, and Turn-1 recipe starter hardening (`demos/real-world-reasoning-agent/`, `gateway/lib/{hairstyleAi,infographicAgent}.js`, `gateway/test/*.test.js`, `.agents/skills/google-maps-a2ui/SKILL.md`)**:
  - **Low-Latency `gemini-4-hydrogen` (`LOW` Thinking) Defaults Across Labs**:
    - Switched `demos/real-world-reasoning-agent/src/lib/config.ts` (`THINKING_CONFIGS`, `AGENT_PROFILES`, `getThinkingConfig`) to `ThinkingLevel.LOW` by default for interactive copilot orchestration, vision checks, and fast UI workers while preserving explicit `medium` and `high` overrides in `AdminPanel.tsx` and `VITE_GEMINI_CHAT_THINKING`.
    - Switched `gateway/lib/hairstyleAi.js` (`/api/hairstyle-ai-studio/analyze`) and `gateway/lib/infographicAgent.js` (`/api/infographic-agent/prepare`) to `thinking_level: 'LOW'` by default (honoring optional `MEDIUM` / `HIGH` overrides on `/prepare`), and parallelized `boundedExplorerAnswer` + `suggestFollowups` via `Promise.all` in `demos/real-world-reasoning-agent/src/explorer/controller.ts`.
  - **Reliable Getting-Started Queries & Self-Contained Turn-1 Recipe Starters**:
    - Added two concise getting-started query pills (`Coffee within a 10-minute walk` and `Park or viewpoint within a 15-minute walk`) to `demos/real-world-reasoning-agent/src/shell/Landing.tsx` beneath `"What do you want to do?"` with queued preflight launch (`pendingGoal`), fail-closed degraded handling, and `>=44px` accessible touch targets.
    - Replaced broken stateful Turn-1 starters in `demos/real-world-reasoning-agent/src/recipes/registry.ts` (`Ad Studio` `"this business"` and `Scout` `"Compare the three strongest sites"`) with self-contained Turn-1 prompts and added regression enforcement in `src/recipes/registry.test.ts`.
  - **Maps JS `Route.computeRoutes` Waypoints & Fast Grounded Place Search**:
    - Fixed `demos/real-world-reasoning-agent/src/services/routes.ts` (`resolveWaypoint`) to pass `new Place({ id })` instances for canonical Place IDs and plain strings for street addresses instead of `{ placeId }` / `{ address }` REST-shaped objects rejected by `google.maps.routes.Route.computeRoutes`.
    - Updated `demos/real-world-reasoning-agent/src/services/mapsGrounding.ts` to query `placesProvider.searchText` (`Place.searchByText`, sorted by proximity to `near`) first when `mapsReady()` is true (~250ms vs ~8.5s), fall back to `destinationLocation` if a Place ID route fails, pass winner coordinates into `lookupWeather`, and filter review chunks (`/maps/reviews/`), strip ` - Google Maps` suffixes, deduplicate `placeId`s, and parse `**Location:**` coordinates on the Gemini `groundingChunks` fallback path.
    - Added `parseTravelMinutes` in `src/explorer/intent.ts` and expanded `cleanSearchQuery` in `src/explorer/runtime.ts` so explicit travel-time prompts (`"Coffee within a 10-minute walk"`) search clean place categories and apply the exact minute ceiling.

- **Labs-wide Gemini 4 Hydrogen + Nano Banana 2.1 upgrade, Google Maps Shortlist URLs, Maps Experience MCP + A2UI v0.1.10 parity, and UI/UX/security hardening (`apps.json`, `gateway/lib/*`, `demos/*`, `.agents/skills/*`, `portfolio/content/pages/privacy.md`)**:
  - **Gemini 4 Hydrogen (`gemini-4-hydrogen`) & Calibrated Thinking Tiers Across Demos and Gateway**:
    - Upgraded `demos/real-world-reasoning-agent` (`src/lib/config.ts`, `src/shell/AdminPanel.tsx`, `server/lib.mjs`, `server/index.mjs`) and `gateway/lib/realWorldReasoning.js` to `gemini-4-hydrogen` with task-matched thinking tiers (`HIGH` for multi-step orchestration/chat, `MEDIUM` for spatial vision/analysis, `LOW` for fast UI workers, follow-up chips, and STT), upgraded video defaults to `gemini-omni-1.2-flash`, allowlisted `gemini-4-hydrogen`, `gemini-4-argon`, `gemini-4-carbon`, `gemini-nano-banana-2.1`, `gemini-omni-1.2-flash`, `gemini-3.8-flash-lite-tts`, `gemini-3.8-flash-tts`, and `gemini-3.5-transcribe`, and raised `RWR_HOSTED_AI_MAX_OUTPUT_TOKENS` / `HOSTED_AI_MAX_OUTPUT_TOKENS` from `2_048` to `32_768` so CoT thinking tokens never starve hosted responses.
    - Upgraded `gateway/lib/infographicAgent.js`, `demos/infographic-agent`, and `.agents/skills/infographic-agent` to `gemini-4-hydrogen` (`MEDIUM` thinking for research/layout planning, `LOW` for `--no-research` CLI, omitting `temperature`) and upgraded studio image generation from sunset `gemini-3.1-flash-image` to `gemini-nano-banana-2.1` (normalizing legacy `gemini-3.1-flash-image` requests and passing `response_format: { type: 'image', aspect_ratio }`), while keeping `gemini-3.1-flash-lite-image` (`Nano Banana 2 Lite`) as the fast default.
    - Upgraded `gateway/lib/hairstyleAi.js` and `demos/hairstyle-ai-studio` to `gemini-4-hydrogen` (`MEDIUM` thinking on `/analyze`) and wired client `Fast` (`gemini-3.1-flash-lite-image`) vs `Studio` (`gemini-nano-banana-2.1`) quality mode selection on `/generate` and `/refine`.
    - Upgraded `gateway/lib/contactSpam.js` to `gemini-4-hydrogen` (`thinkingLevel: 'low'`, `maxOutputTokens: 1024`, no `temperature`, `3_500` ms timeout).
  - **Google Maps URLs "Create a Shortlist" (`map_action=shortlist`)**:
    - Added canonical Place ID normalization and `buildMapsShortlistUrl` (`https://www.google.com/maps/@?api=1&map_action=shortlist&place_ids=...`, up to 20 validated Place IDs) in `demos/real-world-reasoning-agent/src/lib/mapsUrl.ts` and `demos/isochrones/src/geo.js`.
    - Added the `create_maps_shortlist` copilot tool/capability (accepting pasted Google Maps URLs, Place IDs, or queries), `open_maps_shortlist` A2UI action, and 1-click **Open as Maps List** actions across A2UI `SurfaceView`, Explorer `NextActions`, Concierge `ItineraryBoard`, `AgentCanvas`, and Isochrones (`Meet in the Middle`) shared venue results.
  - **Maps Experience Agent Tools MCP (`mapstools.googleapis.com/mcp`) & `@googlemaps/a2ui@0.1.10` Parity**:
    - Added a stateless JSON-RPC 2.0 `POST /api/real-world-reasoning-agent/mcp` proxy in `gateway/lib/realWorldReasoning.js` and `demos/real-world-reasoning-agent/server/index.mjs` pinned to `https://mapstools.googleapis.com/mcp` with strict method (`initialize`, `tools/list`, `tools/call`) and 6-tool (`search_places`, `search_along_route`, `compute_routes`, `lookup_weather`, `resolve_names`, `resolve_maps_urls`) allowlists, rate/daily budget caps, and `X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1`.
    - Added `demos/real-world-reasoning-agent/src/services/mapsExperience.ts` with REST/JS SDK fallback and Agentic Data Visualization `contentToken` registration (`google.maps.Settings.getInstance().addContentTokens`), updated `GoogleMap` and `PlaceDetailsCompact` to `@googlemaps/a2ui@0.1.10` route/place props and dark-mode `--gmp-mat-color-*` tokens, and updated `.agents/skills/google-maps-a2ui/SKILL.md`.
  - **Labs-Wide Security, Accessibility & Copy Polish**:
    - Replaced `win.document.write(...)` in `demos/infographic-agent/src/components/ResultView.tsx` (`handleOpenNewTab`) with safe DOM construction + `win.opener = null` + scheme validation, and replaced `innerHTML` interpolations in `demos/voice-studio/src/main.js` with `replaceChildren` / `textContent`.
    - Replaced the two-column marketing cold-open on `demos/real-world-reasoning-agent/src/shell/Landing.tsx` with a centered minimal `"What do you want to do?"` prompt surface over the map, and passed `internalUsageAttributionIds` via Places UI Kit constructors (`PlaceAutocompleteElement`, `PlaceDetailsCompactElement`, `PlaceDetailsElement`) to avoid post-construction property crashes in Google Maps JS SDK v3.66.
    - Standardized header escape links to `← Fieldwork` (`href="/"`) across all 7 Labs, enforced `rel="noopener noreferrer"` on external `target="_blank"` links (and `?utm_campaign=gmp_git_agentskills_v1` on Maps documentation links), fixed nested `<a>`-inside-`<button>` markup in `ItineraryBoard.tsx`, enforced `>=44px` touch targets and WCAG AA muted-text contrast (`--text-faint` / `--text-muted`), removed em-dashes and stale model badges, and updated `portfolio/content/pages/privacy.md`.

- **Blog UI/UX, navigation simplicity, anti-repetition, and security/privacy copy polish (`portfolio/`, `gateway/`, `demos/{real-world-reasoning-agent,hairstyle-ai-studio,infographic-agent}`, `scripts/writer_app.mjs`)**:
  - **Unified, Single-Landmark Navigation & Touch Targets**:
    - Consolidated desktop `Contact` inside `<nav class="site-nav" aria-label="Primary">` (sharing the active 2px accent underline while hiding `.nav-contact` at `<=720px` so mobile stays on one 5-item row), added `is-active` section highlighting for detail pages and `/resume/` (under `About`), replaced `<p class="footer-links">` with `<nav class="footer-links" aria-label="Footer">` (`Contact · Resume · Privacy · RSS · GitHub · LinkedIn · X · Substack`, removing duplicate `Talks` and `Labs` links), and raised `.footer-links a` and `.more` hit areas to `min-height: 44px`.
    - Positioned `.skip-link` below the sticky header (`top: 4.25rem`) when focused so keyboard `Tab` never overlaps `.site-name`.
    - Linked collection eyebrows (`← Notes`, `← Work`, `← Talks`, `← About` on `/resume/`) and moved `← All notes` below `subscribeSection()` and `commentsSection()` on essay detail pages so the reading flow leads naturally into subscribing and discussion.
    - Removed landing-page `pageActions()` pill clutter from the tops of `/about/` and `/resume/`, simplified `404.html` actions, and added `/hairstyle-ai/` and `/real-world-reasoning/` `308` redirects in `portfolio/build.mjs`.
  - **Copy & UI De-duplication**:
    - Rewrote `profileHeadline` and `intro` in `portfolio/content/site.json` and the closing CTA in `portfolio/build.mjs` so role, headline, lede, and contact invitation appear once without repeated phrases.
    - Kept the editorial AI copyediting disclosure in `.article-colophon` on essays and removed the duplicate disclaimer from the global footer; eliminated duplicate `meta.type` labels between detail eyebrows and `.article-meta` in `portfolio/build.mjs` and `scripts/writer_app.mjs`; formatted detail dates as human-readable dates (`November 1, 2026`).
    - Removed the restated lede sentence in `portfolio/content/writing/why-we-make-decisions.md`, the duplicate first role bullet in `portfolio/content/pages/resume.md`, and the redundant trailing link-only paragraphs across `portfolio/content/talks/*.md`; refocused `portfolio/content/work/trails-ninja.md` from a duplicate `Labs` card to `Fieldwork & Reference Apps`.
    - Removed `-webkit-line-clamp: 2` tablet summary truncation, hardcoded `400px` `.giscus-frame` blank height, and mid-token `<code>` wrapping inside horizontal-scroll article tables (adding pure-CSS scroll shadows on `.table-scroll`) in `portfolio/style.css`.
  - **Security UI/UX, Privacy Completeness & Demo Escape Navigation**:
    - Streamlined `/contact/` (`portfolio/content/pages/contact.md` and `portfolio/build.mjs`) by removing the repeated 4-intent list and contradictory `"ad classifier"` sentence above the form, adding explicit `for`/`id` bindings on all form fields, and placing one accurate disclosure directly beneath `Send note` (`Used only to reply. Messages are screened for spam without your name or email; please don't include secrets or sensitive data. Privacy.`).
    - Tightened `subscribeSection()` microcopy and deep-linked both form notices to `/privacy/#contact` and `/privacy/#email-list`; added the missing `Infographic Agent` Gemini + tab-memory BYOK disclosure to `portfolio/content/pages/privacy.md`.
    - Upgraded `gateway/lib/googleAuth.js` (`/writer/` `401` sign-in), `gateway/lib/auth.js` (private-lab login, fixing `outline:none` keyboard focus loss), `gateway/lib/errorPage.js`, and `gateway/server.js` (`formResponsePage`) to light/dark Fieldwork tokens, semantic `<main>`, `>=44px` controls, and a `← Back to Fieldwork` (`href="/"`) escape link.
    - Deleted dead unvalidated `demos/real-world-reasoning-agent/src/shell/ByokModal.tsx`, fixed `320px` mobile overlap and duplicate home link on `/real-world-reasoning-agent/`, replaced the hidden logo link (`aria-label="Back to Fieldwork"` WCAG 2.5.3 mismatch) and 4x `"Required / Front"` + 3x privacy-copy repetition on `/hairstyle-ai-studio/`, and aligned `/infographic-agent/` BYOK action copy (`Validate and connect`).

- **End-to-end dependency upgrades, security hardening, autonomous remediation pipeline, and UI/UX polish (`package.json`, `portfolio/`, `gateway/`, `demos/*`, `scripts/`, `.github/`, `cloudbuild.yaml`, `docs/ARCHITECTURE.md`)**:
  - **Runtime & Dependency Upgrades**: Set `engines.node` to `>=22` across all workspace packages, upgraded `demos/strava-explorer/server/Dockerfile` to `node:22-slim` and `cloudbuild.yaml` to `curlimages/curl:8.23.0`, and upgraded all 7 demo workspaces to latest releases (`vite` 8.3.8, `@vitejs/plugin-react` 6.3.0, `tailwindcss` 4.3.5, `lucide-react` 1.72.0, `@google/genai` 3.2.0, and security overrides `minimatch` `^11.0.8`, `fast-xml-parser` `^5.12.0`, `image-size` `^2.1.0`, `zod` `^4.6.7`) with 0 `npm audit` vulnerabilities across every lockfile.
  - **Zod v4 / `@a2ui/web_core` Test Compatibility**: Configured `resolve.noExternal: ['@a2ui/web_core']` and aliased `/^zod$/` to `node_modules/zod/v3/index.js` in `demos/real-world-reasoning-agent/vitest.config.ts` so `@a2ui/web_core` runs against Zod v3's bundled subpath while keeping `overrides.zod` on patched `^4.6.7`.
  - **Portfolio, Gateway & Broker Security Hardening**:
    - Escaped `<`, `>`, `&`, `\u2028`, and `\u2029` inside JSON-LD `<script type="application/ld+json">` and inline analytics scripts in `portfolio/build.mjs`.
    - Blocked `javascript:`, `vbscript:`, `data:`, `http:`, and protocol-relative `//` markdown links/images at both build validation (`collectMarkdownLinks`) and HTML rendering (`inlineMd`) in `portfolio/build.mjs` and `scripts/writer_app.mjs`, hardened `/writer/` external action links to allowlisted `https:` hosts with `rel="noopener noreferrer"`, and enforced `MEASUREMENT_ID_PATTERN` validation in `portfolio/build.mjs` and `demos/shared/analytics.mjs`.
    - Enforced `isCrossSitePost()` CSRF validation on `POST /<app>__auth`, checked `authLimiter` before reading request bodies, and returned HTML `413` on oversized login bodies in `gateway/server.js` and `gateway/lib/auth.js`.
    - Hardened `hasGoogleSession()` HMAC-first verification, eliminated duplicate `Set-Cookie` header overwrites, and upgraded the Google OAuth error page in `gateway/lib/googleAuth.js`; validated `owner/repo` syntax in `gateway/lib/writer.js`.
    - Added `form-action 'self'` across CSP policies, `Permissions-Policy` headers, `https://giscus.app` in `style-src` for essay comments, and security headers on `400` path-traversal rejections in `gateway/lib/staticFiles.js`.
    - Hardened the standalone Strava OAuth/photo broker (`demos/strava-explorer/server/broker.js` and `server.js`) with bounded manual redirect validation across allowlisted hosts, streamed byte caps, strict image `Content-Type` enforcement, `request.destroy()` + `413` on oversized JSON bodies, and Cloud Run GFE-aware client IP resolution.
  - **Autonomous Security Remediation & Auto-Deployment Pipeline**:
    - Added `scripts/auto-update-security-deps.mjs` (`npm run security:audit` / `npm run security:fix`), `scripts/lib/npm-bin.mjs`, unit tests in `scripts/test/auto-update-security-deps.test.mjs`, and daily GitHub Action `.github/workflows/security-updates.yml` to audit all lockfiles, apply `npm audit fix` plus test-verified transitive `overrides`, run full workspace checks and `scripts/smoke.mjs`, and open/update an auto-merging PR on `chore/auto-security-updates`.
    - Grouped `security-updates` across all npm and GitHub Actions entries, fixed `/demos/voice-studio` `applies-to: version-updates`, and added `/portfolio` and `docker` entries in `.github/dependabot.yml` and `scripts/lib/labs.mjs`.
    - Added per-package `npm audit --audit-level=moderate` in `.github/workflows/ci.yml`, pinned `ghcr.io/gitleaks/gitleaks:v8.30.1`, moved workflow expressions into `env:` blocks across `ci.yml`, `deploy.yml`, and `stage-social-drafts.yml`, and changed `build-and-smoke` to `if: always() && ...` with explicit upstream result checks so failed matrix jobs cannot skip the branch-protected gate.
    - Updated `scripts/check-scheduled-publish.mjs` and `.github/workflows/deploy.yml` (`parseCloudRunDeployState`) to inspect the live Cloud Run revision so `GITHUB_TOKEN` auto-merged commits on `main` and newly due `publishAt` posts deploy automatically without skipped-tick timestamp drift.
  - **Portfolio & Demo UI/UX and Accessibility Polish**:
    - Fixed `.skip-link` focus clipping (`position: fixed; top: 0.5rem; min-height: 44px`), removed `aria-label="Link to this section"` from `.heading-anchor` links so section headings keep their accessible names, added an accent underline on `nav a[aria-current="page"]`, styled checked `/contact/` intent cards (`.intent-options label:has(input:checked)`), removed dark-mode Giscus iframe borders, added `.button:disabled` styling, and enforced `>=44px` hit heights on `.chip`, `.back a`, and form controls in `portfolio/style.css` and `portfolio/build.mjs`.
    - Added mobile bottom scroll clearance (`pb-36 sm:pb-6`) and `44x44px` navbar key-button sizing in `demos/hairstyle-ai-studio/app/App.tsx`, `aria-label="Share Tour"` + `>=44px` back link + opaque mobile sheet surface in `demos/strava-explorer/`, responsive stepper wrapping in `demos/infographic-agent/`, `aria-pressed` tab state + `>=44px` back link in `demos/voice-studio/`, and explicit `<label for="duration-input">` binding in `demos/isochrones/index.html`.

- **Writing: *Why We Decide Beats What We Decide* (`portfolio/content/writing/why-we-make-decisions.md`, `portfolio/build.mjs`, `scripts/artifact-cards.mjs`, `portfolio/static/img/writing/why-we-make-decisions.svg`, `scripts/lib/content-rules.mjs`, `scripts/writer_app.mjs`, `scripts/social-cards.mjs`, `portfolio/static/social/why-we-make-decisions.jpg`)**:
  - Published the Personal Field Note *Why We Decide Beats What We Decide* (`draft: false`, `noindex: false`, `type: Personal`, `order: 1`, `tags: ["personal", "ai", "field notes"]`) as the featured post on the homepage (`/`) and top entry on `/writing/`, with a basic typographic SVG thumbnail (`/img/writing/why-we-make-decisions.svg`) on the homepage and blog index while keeping the article detail page clean prose without an inline hero banner.
  - Updated `featuredNote()` in `portfolio/build.mjs` to prefer `meta.image` over `meta.socialImage` so the homepage featured card displays the clean SVG thumbnail rather than the Open Graph social preview raster card.
  - Added `'personal'` to `DOMAIN_TAGS` and exempted `type: Personal` writing entries from mandatory header/inline infographics in `scripts/lib/content-rules.mjs`, while surfacing `meta.type` in the article eyebrow and metadata on `portfolio/build.mjs` and `scripts/writer_app.mjs`, and falling back to `meta.socialImage` in list rows when `meta.image` is omitted.
  - Added a 1200x627 portrait social preview card (`why-we-make-decisions.jpg`) and updated `scripts/writer_app.mjs` to render `meta.image` when present and serve static assets from `portfolio/static/`.
  - Updated `scripts/social-cards.mjs` to fall back to `channel: 'chrome'` when Playwright's bundled headless shell binary revision is not present in the local cache.
- **Dependency, security, email, and DNS hardening (`gateway/lib/rateLimit.js`, `gateway/lib/contactSpam.js`, `gateway/server.js`, `docs/DOMAIN_MIGRATION.md`, `.github/dependabot.yml`, `.github/workflows/ci.yml`, `.github/workflows/dependabot-auto-merge.yml`, `Dockerfile`, `cloudbuild.yaml`, `demos/*/package.json`)**:
  - Upgraded all workspace demo dependencies and lockfiles to current releases across `demos/aqi-map`, `demos/isochrones`, `demos/voice-studio`, `demos/hairstyle-ai-studio`, `demos/infographic-agent`, `demos/strava-explorer`, and `demos/real-world-reasoning-agent` (including `vitest` 5.0.5, `jsdom` 30.1.3, `@deck.gl/*` 9.4.1, `@google/genai` 2.32.0, `lucide-react` 1.66.0, `eslint` 10.14.0, and `@types/google.maps` 3.66.9).
  - Upgraded `.github/workflows/ci.yml`, `Dockerfile`, and `cloudbuild.yaml` from EOL Node 20 (`node:20-slim`) to Node 22 LTS (`node:22-slim`), gated the branch-protected `Build all apps + gateway smoke test` check on `package-checks` in addition to `docker-build`, and enabled automatic squash merge for all Dependabot PRs in `.github/workflows/dependabot-auto-merge.yml`.
  - Resolved all 10 high-severity `npm audit` advisories in `demos/real-world-reasoning-agent` (`image-size` `GHSA-w3rx-r6r6-pgpr` / Dependabot alert #349 and `zod` `GHSA-mrhx-c7xc-m3w5`) and all 4 moderate-severity `minimatch` advisories (`GHSA-g3hv-75wg-m249`) in `demos/strava-explorer`.
  - Added the `minor-and-patch` Dependabot group to `/demos/voice-studio` in `.github/dependabot.yml`.
  - Bounded `createRateLimiter` in `gateway/lib/rateLimit.js` with `maxKeys = 10_000` (sweeping expired entries and evicting oldest keys when full) to prevent unbounded memory growth under spoofed-IP floods.
  - Hardened `gateway/lib/contactSpam.js` to pass the Gemini API key via the `x-goog-api-key` request header instead of the URL query string, refund `costMicros` alongside `calls` and `tokens` when the classifier request throws or times out, and cache MX lookup results in a bounded 10-minute TTL map.
  - Hardened `/api/subscribe` and `/api/contact` in `gateway/server.js` to strip control characters (`\r`, `\n`, `\t`), reject whitespace or multiple `@` symbols in email addresses, and retry transient Resend `429`/`5xx`/network failures once before returning `502`.
  - Updated `docs/DOMAIN_MIGRATION.md` with explicit `ryanbaumann.dev` email authentication and DNS records (`_dmarc.ryanbaumann.dev`, apex SPF `v=spf1 -all`, `CAA`, `www` CNAME TTL alignment) and the January 5, 2027 Cloud DNS cross-zone CNAME chasing verification runbook for `geojson-bq-blog`.
- **Contact form spam filter and triage (`gateway/lib/contactSpam.js`, `gateway/lib/rateLimit.js`, `gateway/server.js`, `portfolio/build.mjs`, `privacy.md`)**:
  - Dropped certain bots silently: a filled honeypot, a `POST` with no `Origin` and no `Sec-Fetch-Site`, a form filled in under 3 seconds, or a known form-stuffing bot template (`"I would like more information. Please contact me by email..."`, `"hear more about special offers..."`, `"interested in product news..."`) submitted without JavaScript timing. Each drop writes one log line with the reason, email domain, and intent only.
  - Ran bot checks before the Gemini and DNS calls, so scripted spam uses no classifier quota.
  - Added rules for development shops, marketing agencies, AEO/GEO cold outreach, quote/price-list pitches, form-stuffing templates, sponsored posts, crypto pitches, and opt-out footers. A rule match stays flagged even when the model allows the message.
  - Fixed `clientIp()` on Cloud Run direct ingress so single-hop `X-Forwarded-For` headers from the Google Front End link-local socket (`::ffff:169.254.169.126`) resolve the visitor's real IP instead of the GFE proxy address.
  - Replaced the `[Likely advertising]` subject prefix with `[Spam? <category>]` for likely pitches and `[Check]` for messages worth a second look.
  - Added a triage block to each email: verdict, model reason, matched phrase, flags, fill time, sender domain and MX status, link count, IP, browser, language, referrer, and search links for the sender.
  - Disclosed the new request details on the privacy page.

- **Gateway security hardening (`gateway/server.js`, `gateway/lib/googleAuth.js`, `gateway/lib/infographicAgent.js`)**:
  - Rejected cross-site `POST` requests to `/api/contact`, `/api/subscribe`, `/api/isochrones`, `/api/hairstyle-ai-studio/*`, and `/api/infographic-agent/*` with `403`. The guard trusts `Sec-Fetch-Site` first and compares `Origin` to `Host` only as a fallback.
  - Escaped the error text on the Google login page. Rate-limited `/auth/google` and `/auth/google/callback`. Mapped status-coded login errors to an HTML page instead of a `500`.
  - Stopped raw upstream Gemini error bodies from reaching the infographic client. Mapped `401`/`403`/`429` to plain messages.
  - Accepted both `model`/`imageModel` and `previousImage`/`previousImageBase64` in infographic render requests.
  - Added per-IP limits to BYOK text endpoints. Stripped CR/LF from contact `name` and `intent` before they reach the email subject.
  - Added dark mode to the contact and subscribe confirmation page.
- **Portfolio copy (`portfolio/content/**`, `apps.json`)**:
  - Removed section intro subtitles. Rewrote the hero and talk bodies in first person.
  - Removed competitor model names, sarcasm, and spaced-hyphen dashes from essays. Aligned the DevX essay metric with the evidence ledger.
  - Renamed the Code Assist talk to "Grounding AI Agents in Geospatial Context" and regenerated its artifact card.
- **Content rules (`scripts/lib/content-rules.mjs`, `scripts/lib/voice-lexicon.json`)**: added `W-SPACED-HYPHEN`, `W-COMPETITOR-MODEL`, `W-AVOID-WORD` (`solution`, `empower`; job titles exempt), and `W-ABSOLUTE` (`every launch`).
- **Portfolio UX (`portfolio/build.mjs`, `portfolio/style.css`)**:
  - Removed lede subtitles from work, talk, script, and standalone pages. Added a homepage closing call to action and per-section meta descriptions.
  - Consolidated header rules. Added distinct press states, 44px coarse-pointer targets, and reduced-motion handling. Stopped featured-image cropping.
  - Made wide tables keyboard-scrollable. Turned 404 links into buttons. Shortened the footer disclosure.
- **Demo accessibility (`demos/*`)**:
  - Added accessible names to Places autocomplete inputs (aqi-map, isochrones) and icon buttons (strava-explorer, real-world-reasoning-agent, infographic-agent).
  - Kept the home link visible on mobile in aqi-map and isochrones.
  - Turned the strava-explorer bottom-sheet handle into a labeled button. Stepped the follow camera every 2 s when reduced motion is on.
  - Added baseline `:focus-visible` outlines to strava-explorer, hairstyle-ai-studio, and infographic-agent.
  - infographic-agent: grouped controls with `aria-pressed`, added a show/hide toggle to the key field, and raised muted-text contrast.
  - real-world-reasoning-agent: kept the status bar clear of the fixed home link.

- **Agent workflow: subagent routing pointer (`AGENTS.md`, `LEARNINGS.md`)**:
  - Added a pointer to the global `runner` / `builder` / `analyst` / `strategist` subagent roster and its routing rules.
  - Recorded that agent frontmatter accepts only `model: inherit | flash | pro`; full model IDs drop the agent silently.

- **Agent skills: removed repo duplicates of global skills (`.agents/skills/`, `AGENTS.md`, `scripts/new-post.mjs`, `portfolio/README.md`)**:
  - Removed the repo copies of `portfolio-writing` and `google-maps-platform`. Both now load only from the global skills directory.
  - Promoted the newer repo `portfolio-writing` content (Aug 8 version plus `references/`) into the global skill before removal.
  - Moved the repo-only Maps checks (dark-host Places tokens, CSP origins, `csp` manifest field) into the `AGENTS.md` mapping guidelines.
  - Removed the `google-maps-platform` frozen eval suite with its skill. `npm run skills:improve` now validates 8 local skills.

- **Editorial Revision: "A Model Router Needs a Scoreboard" (`portfolio/content/writing/the-model-that-picks-your-platform-doesnt-write-the-code.md`)**:
  - Restored authentic essay voice, eliminating meta-commentary fourth-wall breaks about earlier drafts and git commits.
  - Grounded opening in real developer friction: observing a lightweight model burn 42,000 tokens in a retry loop on a routine dependency bump.
  - Articulated the hidden cost of under-capable routes: thrashing on schemas, mangled lockfiles, and expensive rescue turns.
  - Framed correctness as the hard gate: single-run completions say nothing about variance; routing decisions require empirical testing on held-out tasks.
  - Highlighted the five core scoreboard metrics (pass rate, retry count, wall-clock latency, total tokens, effective cost) and the architectural separation between planning orchestrators and worker coders.
  - Incorporated local Gemma 4 and Hemmingway model critiques to eliminate corporate fluff and sharpen active verbs and rhythm.


- **Editorial Revision: "Fine-Tuning Was the Easy Part" (`portfolio/content/writing/fine-tuning-was-the-easy-part.md`)**:
  - Grounded the opening hook in concrete developer billing traps: autonomous coding agents default to kitchen-sink field requests on Place Details, turning inexpensive calls into high-tier billing events.
  - Reinforced the core anti-slop eval principle: code syntax graders (valid JSON) fail to catch over-fetching; eval graders must penalize economic friction to enforce model restraint.
  - Paced cadence with natural periods instead of dense semicolon chains.
  - Clarified the distribution ladder (humans/apps -> agent harness -> model weights) and grounded "share of gradient" in whether future models learn current platform APIs or outdated web snippets.

- **Local Hemmingway Writing Review Model & CLI (`scripts/local_hemmingway.py`, `scripts/hemmingway.mjs`, `scripts/hemmingway-local.sh`, `package.json`)**:
  - Implemented local Apple Silicon Metal MLX runner for `Altworld/Hemmingway-1` (and local 4-bit Qwen 3.8 27B architecture) following the same architecture as the existing fine-tuned Gemma 4 copyediting runner.
  - Added native dynamic architecture mapping (`qwen3_5_text` -> `qwen3_5`) in `mlx_lm.utils.MODEL_REMAPPING`.
  - Enforced pure stdout output for critique results with diagnostic/progress logging routed strictly to `stderr`, enabling seamless piping directly to subagents (`npx hemmingway review <file> | subagent`).
  - Added `hemmingway` binary to `package.json` with npm scripts (`hemmingway`, `hemmingway:review`, `hemmingway:edit`).
  - Added comprehensive test coverage in `scripts/test/hemmingway_test.py` and `scripts/test/hemmingway.test.mjs`.
  - Updated `.agents/skills/portfolio-review/SKILL.md` to include Hemmingway in the local verification and review toolchain.

- **Essay revision: "Can I Build an AI Agent That Doesn't Write Slop?" (`portfolio/content/writing/`)**:
  - Incorporated reader critique feedback: added a compact evaluation scorecard with pass rates, 95% confidence intervals, and failure mode analysis.
  - Addressed Task 1 and Task 2 difference comparisons to highlight Pipeline C's direct phrasing and outcome-first ordering.
  - Translated academic odds ratios into plain English so statistical findings are accessible without prior training.
  - Restructured "What I learned" to break artificial 3x3 template symmetry and clarify citation hallucination limits.
  - Applied local fine-tuned model review refinements: sharpened synthesis lead sentence into direct builder phrasing and refined verdict flow.

- **Fieldwork Writer Studio: Scrollable Unified Diff & In-Situ Rich Diff Preview (`scripts/writer_app.mjs`)**:
  - Fixed CSS grid and flexbox overflow clamping (`min-height: 0`, `min-width: 0`, `overflow-y: auto`, `height: calc(100% - 40px)`) so the unified `git diff` view scrolls smoothly across long diffs.
  - Implemented an in-situ **Rich Diff** mode (`mode-rich-diff-btn`) featuring block-level chunking, longest-common-subsequence word-level diffing (`<ins>` / `<del>`), and added/removed block callouts rendered directly in the site's typography and theme system.
  - Fixed mobile preview device frames and rich diff responsive overflow: added 320 px Small Mobile alongside 375 px Mobile, constrained frame heights to available vertical space, and added flex wrapping to prevent banner and table blowout on mobile viewports.

- **Global site footer & article disclosure (`portfolio/build.mjs`, `scripts/writer_app.mjs`)**:
  - Updated footer on all pages and article colophons to: "Written by Ryan Baumann, with copyediting assistance by AI."

- **Repository security, performance, content, and UX audit (`gateway/`,
  `portfolio/`, `demos/`, `docs/`)**: Implemented the confirmed technical and
  interface findings from PR #259. Essay copy remains unchanged after owner
  review.
  - Hardened writer Google OAuth claim validation so false verification values
    and missing or malformed expiry claims are denied.
  - Replaced the default inline-script CSP allowance with build-generated,
    per-page SHA-256 hashes, and added a least-privilege Google Fonts profile.
  - Completed standards-aware content negotiation, conditional request,
    bodyless `HEAD`, `Vary`, and stream cleanup behavior with a repeatable
    static-server benchmark.
  - Updated Atlas's vulnerable `fflate` transitive dependency and Strava's
    development lockfile advisory. Documented the remaining unpatched
    `image-size` chain and its current reachability.
  - Corrected contact, privacy, subscription, demo UI, and README descriptions
    where they disagreed with implemented behavior. Essay copy remains unchanged.
  - Fixed 320 px overflow, touch-target sizing, reduced-motion handling, and
    API-key dialog keyboard/focus behavior in Infographic Agent, Voice Studio,
    and Hairstyle AI Studio.

### Added
- **PR #259 execution plan (`docs/`)**: Added the security, performance, copy,
  and UX implementation handoff, including parallel ownership, verification,
  and Clarity-based review of Ryan's voice and narrative across blogs and pages.
  This documents planned work; it does not mark the audit follow-ups complete.
- **Real World Reasoning Agent: Gateway Latency Optimization & Cloud Run Keep-Alive (`gateway/`, `demos/real-world-reasoning-agent`)**:
  - Configured explicit HTTP `server.keepAliveTimeout = 65_000` and `server.headersTimeout = 66_000` on the root Node gateway to comfortably exceed Cloud Run and load balancer 60-second idle connection timeouts, eliminating transient 502 Bad Gateway / ECONNRESET errors on reused TCP sockets.
  - Added `x-accel-buffering` to `SAFE_UPSTREAM_RESPONSE_HEADERS` to prevent downstream reverse proxies from buffering SSE streaming tokens.
  - Expanded `BASE_GEMINI_MODELS` in both gateway and demo server allowlists to include `gemini-3.7-pro`, `gemini-3.1-flash-image`, `gemini-3.1-pro-preview`, `gemini-3.1-pro`, `gemini-3-flash-preview`, and `gemini-3-pro-preview`.
  - Fixed literal backslash escaping in JSX text nodes (`MapErrorNotice.tsx`).
  - Consolidated `.copilot-toolchip-details__body` CSS definitions and added text truncation for long tool call summaries.
  - Added `flexWrap: 'wrap'` to `.mission-actions` in `Landing.tsx` for clean responsive mobile button wrapping.
- **Google Maps Agentic UI (MAUI / A2UI v1.0) Catalog Upgrade & Skill (`.agents/skills/google-maps-a2ui/SKILL.md`)**:
  - Integrated official Google Maps Agentic UI (`googlemaps/a2ui` v1.0.0) specifications and catalog schema identifier `a2ui://maps-agentic-ui-catalog.json`.
  - Added support for A2UI v1.0 single-message `createSurface` payloads with embedded initial `components` and `dataModel` arrays.
  - Added MAUI component implementations and catalog bindings for `GoogleMap` (with `mapId`, `gestureHandling`) and `PlaceDetailsCompact` with dynamic orientation support (`horizontal` vs `vertical`) and attribution forwarding.
  - Added golden render fixture tests in `demos/real-world-reasoning-agent/src/genui/catalogSubset.test.tsx` verifying schema compliance and clean rendering.
- **Real World Reasoning Agent: Rich Thinking & Loading Experience (`demos/real-world-reasoning-agent`)**:
  - Reordered message list and active work indicator to render in true chronological order with the user prompt on top and the loading card directly beneath.
  - Dynamic thinking phases: replaced generic loading copy with live reasoning phase badges (`GEMINI REASONING`, `TOOL EXECUTION`, `IMAGERY GENERATION`), tool rationale descriptions, live elapsed timer (`⏱ 4s`), and running/completed tool checklists with animated pulsing dots and checkmarks.
  - Real-time provisional prose streaming: unsuppressed streaming model text to render smoothly with animated pulsing cursor (`▋`) as tokens arrive.
  - Mobile layout & collision fix: adjusted mobile `@media (max-width: 760px)` statusbar clearance to `right: max(136px, calc(env(safe-area-inset-right) + 128px))` to eliminate visual collision with `.fieldwork-home-link` (`ryanbaumann.dev`).
  - Validated responsive layout and touch targets (≥44×44px) across Desktop (1440×900), Tablet (768×1024), and Mobile (390×844) viewports with Playwright visual testing.

### Changed
- **Gemini Model Upgrades: Gemini 3.8 Flash & Gemini Omni 1.1 Flash Preview**:
  - Upgraded all Flash model usage across the repository to `gemini-3.8-flash`:
    - `demos/real-world-reasoning-agent`: Updated default orchestrator, worker, vision, and STT routing to `gemini-3.8-flash` (`src/lib/config.ts`); updated server and gateway allowlists (`server/lib.mjs`, `gateway/lib/realWorldReasoning.js`), admin panel (`AdminPanel.tsx`), and tests.
    - `demos/hairstyle-ai-studio`: Upgraded opt-in hairstyle recommendation analysis in gateway (`gateway/lib/hairstyleAi.js`) to `gemini-3.8-flash` with LOW thinking; updated tests and documentation.
    - `demos/infographic-agent`: Upgraded research orchestrator to `gemini-3.8-flash` across web app, UI components, gateway service (`gateway/lib/infographicAgent.js`), and skill (`.agents/skills/infographic-agent/`).
  - Upgraded all Gemini Omni Flash video generation references and model routing to `gemini-omni-1.1-flash-preview`:
    - `demos/real-world-reasoning-agent`: Updated default omni model to `gemini-omni-1.1-flash-preview` in `src/lib/config.ts`, `src/ai/video.ts`, `server/lib.mjs`, allowlists, and tests.
    - `gateway/`: Updated `BASE_GEMINI_MODELS` and test suites in `gateway/lib/realWorldReasoning.js` and `gateway/test/realWorldReasoning.test.js`.
  - Upgraded all globally installed Gemini skills (`gemini-api-dev`, `gemini-live-api-dev`, `gemini-agents-api`, `gemini-omni-flash-api`, `google-antigravity-sdk`, `google-cloud-solution-build-deploy-agents`, `infographic-agent`, etc.) to their latest versions.
- **Local Copywriter Web App & Live Preview Studio (`scripts/writer_app.mjs`, `npm run writer`)**:
  - Zero-dependency local Node server and split-pane web studio running at `http://localhost:8090/`.
  - Dual-pane layout featuring real-time Markdown editing synchronized with live sandboxed article preview using exact portfolio `style.css` and `markdownToHtml()`.
  - Google Docs-style inline suggestions: text selection triggers local Gemma 4 rewrite on Apple Silicon Metal via MLX with inline `<del>` / `<ins>` diff cards and 1-click keyboard shortcuts (`Cmd+K` to suggest, `Cmd+Enter` to accept, `Esc` to dismiss).
  - Draft voice review drawer, thesis-driven headline generator, and instant deterministic regex linter for em-dashes and banned hype phrases.
  - Device frame switcher (Desktop, Tablet, Mobile) and bidirectional click-to-edit jumping from rendered preview elements back to source editor lines.
  - Direct local file persistence to `portfolio/content/writing/*.md` and `portfolio/content/work/*.md`.
- **Tasteful AI Editorial Disclosure for Articles (`portfolio/build.mjs`, `portfolio/style.css`)**:
  - Added a dedicated `.article-colophon` and `.article-disclosure` block to the bottom of all Field Notes articles: `"Written by Ryan Baumann. Fine-tuned local language models assist with copyediting and voice consistency; all ideas, analysis, and code are my own."`
- **Multi-Model Design of Experiments (DoE) for Local Voice Fine-Tuning (`scripts/run_doe_experiment.py`)**:
  - Benchmark suite and fine-tuning harness evaluating top Hugging Face 24B–31B foundation models against Gemma 4 baselines on Apple Silicon Metal: **Qwen 3.8 27B Dense**, **Qwen 3 30B-A3B MoE**, and **Devstral Small 2 24B**.
  - **Qwen 3.8 27B Dense (`mlx-community/Qwen3.8-27B-4bit`)**: LoRA fine-tuning yielded a +13 percentage point gain (27% base -> **40% clean pass rate**, 19/48 items), cutting total errors from 62 down to 37 and fixing 11 failing items across critique, edit, and presentation tasks.
  - **Qwen 3 30B-A3B MoE (`mlx-community/Qwen3-30B-A3B-Instruct-2507-4bit`)**: Blazing fast training throughput (**~162 tokens/sec**, 3.93 minutes total), lifting clean pass rate from 2% to **38% clean pass rate** (+36% gain; 17 items fixed, 0 broken) and completely eliminating base model em-dashes (44 -> 0 failures).
  - **Devstral Small 2 24B (`mlx-community/Devstral-Small-2-24B-Instruct-2512-4bit`)**: Zero-shot baseline evaluated at 8% clean; demonstrated vulnerability to mode collapse under standard LoRA learning rates, establishing the requirement for architecture-tailored learning rate schedules.
  - Confirmed **Gemma 4 31B Dense (54% clean)** as the overall quality champion across complex stylistic constraints and 100% fact retention.
- **Full-Corpus Editorial Review via Local Gemma 4 31B Dense R8 (`scripts/review_all_published.py`)**:
  - Automated editorial peer review across all 6 published articles using fine-tuned Gemma 4 31B Dense Round 8 (`adapters/gemma-4-31b-ryan-voice-v8`).
  - Implemented an independent subagent reviewer team (maker/checker loop) to evaluate each model critique against `.agents/skills/portfolio-writing/SKILL.md`, filtering out false antithesis flips, stripping buzzwords and em-dashes, strengthening first-person active voice, and preserving technical metrics and URLs.
  - Applied reviewed and vetted edits to all 6 published essays: `can-i-build-an-ai-agent-that-doesnt-write-slop.md`, `builder-platforms-grow-by-owning-the-agent-loop.md`, `devex-is-a-growth-discipline.md`, `fine-tuning-was-the-easy-part.md`, `loop-engineering-coding-agent.md`, and `the-model-that-picks-your-platform-doesnt-write-the-code.md`.
- **Local Synthetic Review Web App & Multi-Agent Dataset Pipeline (`scripts/review_app.mjs`, `scripts/generate_review_candidates.py`)**:
  - Interactive local A/B review web app with keyboard shortcuts (`1` for option A, `2` for option B, `R` to remove, `E` for custom surgical edits).
  - Grounded candidate generator extracting real-world writing patterns, architectural case studies, and talk outlines from `portfolio/content/`.
  - Multi-category subagent synthesis pipeline creating diverse, non-duplicative training pairs across `Draft`, `Edit`, `Critique`, `Headline`, `Present`, and `Abstention` tasks.
  - Round 8 SFT LoRA fine-tuning on Gemma 4 26B-A4B (`adapters/gemma-4-26b-ryan-voice-v8`), achieving a **42% clean pass rate** (20/48 items) on the held-out benchmark suite, with 100% em-dash elimination (`G-EMDASH`), 100% headline count adherence (`G-HEADLINE-COUNT`), and 98% hype suppression (`G-HYPE`).
  - Round 8 SFT LoRA fine-tuning on Gemma 4 31B Dense (`adapters/gemma-4-31b-ryan-voice-v8`), achieving a new benchmark-high **54% clean pass rate** (26/48 items, 95% CI 40–67%) on the held-out suite (up from 44% in Round 6 Dense and 42% on 26B-A4B), with **100% Headline pass rate** (6/6 items), **80% Present pass rate** (4/5 items), **98% hype/AI-tell suppression**, **98% em-dash suppression**, and **94% verbatim echo resistance** (`G-ECHO`).

### Changed
- **Real World Reasoning Agent: Gemini Maps Grounding Migration**:
  - Migrated the Real World Reasoning Agent demo from Grounding Lite MCP to native Gemini Maps Grounding.
  - Configured `tools: [{ googleMaps: {} }]` with retrieval coordinates on `generateContent` requests.
  - Preserved first-party Routes and Weather provider delegation for candidate verification.
  - Removed deprecated `/gmp/grounding-lite/mcp` routes and obsolete gate logic from the gateway and dev servers.
  - Enabled the gateway free tier by default with server-hosted Gemini credentials.
- Pinned `can-i-build-an-ai-agent-that-doesnt-write-slop.md` (`order: 1`) as the primary featured article on the homepage, and updated `portfolio/build.mjs` (`buildHome`) to deterministically sort pinned entries by `meta.order` ascending.
- Standardized `portfolio/content/writing/can-i-build-an-ai-agent-that-doesnt-write-slop.md` to exclusively reference **Gemma 4 31B Dense** evaluation results and plain English benchmark descriptions (`Overall Clean Pass Rate`, `Headline Formatting`, `Marketing Hype Suppression`, `Em-Dash Elimination`), removing iteration numbers and internal benchmark labels.

### Fixed
- Fixed Gemini rate limiting, quota exhaustion, and prepayment credit depletion handling across demo apps:
  - `gateway/lib/rateLimit.js`: Added hosted Gemini health probe state tracking (`recordHostedGeminiFailure`, `recordHostedGeminiSuccess`, `isHostedGeminiHealthy`, `getHostedGeminiHealth`) with 5-minute cooldown and recovery on successful requests/validations.
  - `gateway/lib/rateLimit.js`: Transitioned daily Gemini rate limiting to a cost-based model ($0.60/user/day, $5.00/global/day) with Gemini context caching discount tracking (~75% reduction on cached prompt tokens: $0.025/M tokens vs $0.10/M uncached tokens, $0.40/M candidate tokens), multi-turn delta cost reconciliation, and clear dollar-denominated limit messages.
  - `gateway/lib/realWorldReasoning.js`: Added cost estimation and dynamic usage/cost reconciliation for streaming and interactions endpoints via `extractGeminiUsageAndCost`.
  - `gateway/server.js`: Added cost estimation and usage reconciliation for Hairstyle AI Studio, Infographic Agent, and Contact spam classification.
  - `gateway/lib/realWorldReasoning.js`: Dynamically reports `gemini: false` and `hostedGemini: false` in `/capabilities` when the server-hosted quota is depleted, while allowing personal BYOK keys to immediately restore live reasoning; short-circuits hosted `/ai/*` proxy requests with HTTP 503 `FREE_TIER_UNAVAILABLE` when unhealthy, and records health transitions on upstream 429/401 responses.
  - `gateway/server.js`: Updated `/api/hairstyle-ai-studio/quota` and `/api/infographic-agent/quota` to report `hostedAvailable: Boolean` dynamically based on health state, and short-circuits hosted image generation/refinement requests with HTTP 503 `FREE_TIER_UNAVAILABLE` when the hosted key is depleted.
  - `demos/real-world-reasoning-agent`: Excluded rate limit and credit exhaustion errors from stream retry loops to eliminate 24+ second hangs and unhandled transition rejections (`AbortError: Transition was skipped`); expanded error matcher to detect `RESOURCE_EXHAUSTED`, `prepayment credit`, `status: 429`, and gateway error codes to instantly trigger the BYOK key dialog and set degraded state; updated `Landing.tsx` so the main CTA button remains active and opens the Gemini key modal with "Connect Gemini to continue" when hosted quota is depleted.
  - `gateway/lib/infographicAgent.js`: Mapped upstream 429 errors under hosted credentials to HTTP 503 `FREE_TIER_UNAVAILABLE` (matching `hairstyleAi.js`) and personal key 429 to `GEMINI_QUOTA_EXHAUSTED`.
  - `demos/infographic-agent`: Updated response error handler to recognize HTTP 503 and unavailable/exhausted codes as rate limits and automatically pop the BYOK modal.
  - `gateway/lib/realWorldReasoning.js`: Corrected default `dailyAiCap` in `configFromEnv` to 1,000 (matching `DEFAULT_GEMINI_LIMITS.globalMaxCalls`).
- Fixed Google Maps 3D camera transition promise rejections (`AbortError: Transition was skipped`) in `demos/real-world-reasoning-agent` by wrapping `map3d.flyCameraTo` and `map3d.flyCameraAround` calls to cleanly catch superseded animation aborts.
- Fixed `gemini-3.7-flash:generateContent` HTTP 400 Bad Request errors by removing unsupported `minimal` thinking level on `gemini-3.7-flash` (and `gemini-3.1-pro`) and standardizing on **LOW** thinking (`ThinkingLevel.LOW`) for simple UI, utility, voice STT, and fast workers across `demos/real-world-reasoning-agent`.
- Fixed Places UI Kit console warnings (`<gmp-internal-use-place-details-compact>: Ignoring <gmp-place-details-place-request> with no place.`) across `MarkerPlaceCard.tsx`, `PlaceCard.tsx`, and `ClaimLens.tsx` by validating non-empty place IDs and assigning both property and attribute on custom elements.
- Configured real dark styled Map ID (`9e6b48a5b3653026f9d7556d`) as `DEFAULT_MAP_ID` in `demos/real-world-reasoning-agent/src/lib/config.ts` matching other portfolio Maps demos.
- Fixed CSP violation in `infographic-agent` by configuring `"csp": "maps"` in `apps.json`, allowing Google Fonts stylesheets and font files.
- Fixed Gemini Interactions API 400 Bad Request errors in `gateway/lib/infographicAgent.js` and `gateway/lib/hairstyleAi.js` by structuring `generation_config: { thinking_level: 'low' }` according to REST API specification instead of top-level `thinking_config`.
- Fixed inline markdown parsing in `portfolio/build.mjs` (`inlineMd`) to preserve code spans using placeholders before bold/italic parsing, preventing asterisks inside inline code (e.g. `` `G-HEADLINE-*` ``) from breaking surrounding emphasis.
- Added canonical URL and OpenGraph / Twitter social metadata tags to `demos/infographic-agent/index.html` to pass production smoke test deployment assertions.

### Changed
- Applied fine-tuned Gemma 4 31B Dense editorial critique recommendations to `can-i-build-an-ai-agent-that-doesnt-write-slop.md`:
  - Replaced generalized consensus opening with direct developer friction and tightened opening thesis.
  - Eliminated stock AI tells, meta-narratives ("I started where everyone starts"), and false antithesis flips.
  - Smoothed list introductions and pacing in Step 2 to eliminate repetitive colon-led setups.
  - Executed live, verbatim generations across dedicated subagent pipelines (Gemini 3.7 Flash base zero-shot, Gemini 3.7 Flash prompted with voice skill, and fine-tuned Gemma 4 31B Dense Round 8 LoRA on Apple Silicon Metal) with compact brevity constraints (under 275 characters) for scannable comparison tables.
  - Added responsive horizontal scrolling styles (`.table-scroll` container, touch scrolling, borders, styled headers) in `portfolio/style.css` for mobile viewports.
  - Restructured takeaways into "What I learned", "Where fine-tuning succeeded", "Where fine-tuning failed", and "The better path" with crisper trade-offs and modular pipeline guidance.
  - Rewrote verdict with punchy conclusions on human editorial judgment while strictly adhering to punctuation constraints.
- Refined editorial essay rendering and stripped HTML comment cruft in `portfolio/build.mjs`:
  - Updated `markdownToHtml` and `writeMarkdownMirror` to cleanly strip HTML comments (`<!-- ... -->`) such as `<!-- lint-ignore -->` from rendered HTML output and markdown mirrors.
  - Enhanced blockquote parser to support multiline quote formatting separated by empty `>` lines.
  - Refined model comparison outputs in `can-i-build-an-ai-agent-that-doesnt-write-slop.md` with styled typography, bold pipeline headers, and high-contrast SVG figures.
- Upgraded agent-driven demo models and thinking level configurations across the repository to `gemini-3.7-flash`:
  - **Atlas Real-World Reasoning Agent (`demos/real-world-reasoning-agent`)**:
    - Upgraded primary orchestration model to `gemini-3.7-flash` with **HIGH** thinking (`ThinkingLevel.HIGH`, tunable to `MEDIUM`/`LOW`).
    - Routed bounded task agents (formatting, dynamic follow-up chips, grounded briefs, voice STT transcription) to `gemini-3.7-flash` with **LOW** thinking (`ThinkingLevel.LOW`), guarding against unsupported `minimal` thinking.
    - Routed multimodal reasoning and vision analysis to `gemini-3.7-flash` with **LOW** thinking (`ThinkingLevel.LOW`).
    - Updated gateway and demo server proxy allowlists, Admin panel model switcher, and validation suites.
  - **Hairstyle AI Studio (`demos/hairstyle-ai-studio`)**:
    - Upgraded opt-in hairstyle recommendation analysis in gateway (`gateway/lib/hairstyleAi.js`) to `gemini-3.7-flash` with **LOW** thinking (`{ thinking_level: 'LOW' }`).
  - **Infographic Agent (`.agents/skills/infographic-agent`)**:
    - Upgraded research orchestrator to `gemini-3.7-flash` across skill script, CLI runner, package metadata, and documentation.

### Added
- Brought **Infographic Agent (`demos/infographic-agent`)** in-house as a first-party workspace demo app:
  - Deployed alongside portfolio and demo apps in the unified Cloud Run gateway.
  - Zero-npm-dependency backend handler (`gateway/lib/infographicAgent.js`) mounted at `/api/infographic-agent/*` (`/prepare`, `/render`, `/validate-key`).
  - Web demo defaults to `gemini-3.7-flash` for structured research analysis and `gemini-3.1-flash-lite-image` for high-throughput image rendering, with tab-memory personal key override for high-res `gemini-3.1-flash-image`.
  - Skill (`.agents/skills/infographic-agent`) standardized on `gemini-3.7-flash` and `gemini-3.1-flash-image`.
- Added **Gemini Omni Rate Limiting (`geminiOmniRateLimiter` in `gateway/lib/rateLimit.js`)**:
  - Enforces strict rolling 24-hour limits on expensive Omni models in Atlas Real-World Reasoning Agent: **2 requests/day per user** and **10 requests/day globally**.
- Implemented **Automatic "Bring Your Own Key" (BYOK) Triggering** on rate limits across all demos:
  - `demos/hairstyle-ai-studio`: opens key dialog and displays actionable connect button in error alerts on 429 or quota exhaustion.
  - `demos/real-world-reasoning-agent`: dispatches global key dialog on 429 across chat engine, image generation, and video generation pipelines.
  - `demos/infographic-agent`: auto-opens personal key modal on 429 / daily limit exhaustion with seamless key validation and retry.
- Implemented **Circular Bucket Rate Limiter (`gateway/lib/rateLimit.js`)** for all hosted Gemini API gateway traffic:
  - Enforced personal user / IP rolling 24-hour caps (**100 calls/day** or **100,000 tokens/day**) and shared global rolling 24-hour caps (**1,000 calls/day** or **1,000,000 tokens/day**).
  - Designed as a zero-dependency 24-hour ring buffer of 288 five-minute buckets with O(1) mutations and rolling window sum.
  - Integrated across `/api/hairstyle-ai-studio/*` (generate, refine, analyze), `/api/real-world-reasoning-agent/*` (`/ai/*` interactions, `/ai/validate`, and generateContent/streamGenerateContent routes), `/api/infographic-agent/*` (prepare, render), and `/api/contact` (spam classification).
  - Added token extraction and reconciliation (`extractGeminiTokenUsage`) handling standard JSON responses (`usageMetadata`), streaming SSE chunk feeds, Interactions API step responses, and text fallbacks with pre-request token reservation and refunding on upstream failure.
- Fine-tuned and evaluated **Round 6 Gemma 4 31B Dense** adapter (`adapters/gemma-4-31b-ryan-voice-v6`) across the 48-item held-out suite:
  - Lifted clean item pass rate to **35% (17/48 items clean, 95% CI [23%–50%])**, up from 25% on MoE 26B-A4B.
  - Reduced total error-level failures from 56 down to **39** (30% error reduction).
  - Achieved **100% fact retention** (`G-FACT-KEEP` 11/11 passed), **zero repetition loops** (`G-LOOP` 48/48 passed), **87% edit preservation** (`G-EDIT-PRESERVE`), and cut verbatim echo failures by 55% (`G-ECHO` down to 5 failures).
  - Higher voice fidelity and semantic stability across `Critique` (33% clean), `Present` (60% clean), and `OOD` (67% clean).
- Fine-tuned and evaluated **Round 6 MoE 26B-A4B** adapter (`adapters/gemma-4-26b-ryan-voice-v6`) across the 48-item held-out suite:
  - 245 micro-pairs (221 train, 24 val) adding surgical edits, fact preservation pairs, negative grounding abstentions, and strict length bounds.
  - Achieved **50% clean pass rate on Draft tasks** (4/8 items clean), 98% pass on `G-EMDASH` (47/48), 98% pass on `G-AI-TELLS` (47/48), 100% on `G-ANNOUNCE`, `G-SCAFFOLD`, and `G-WEAK`.
  - Added dynamic task-specific generation token budgeting (`Headline: 512`, `Draft/Present: 1024`, `Critique: 800`, `Edit: 512`, `OOD: 768`) in `scripts/voiceeval/suite.py` and `scripts/voice_eval.py`, eliminating truncation artifacts (`G-TRUNCATED` 100% pass).
  - Wired local Gemma 4 voice model into npm workflows (`npm run voice:review`, `npm run voice:edit`, `npm run voice:headline`, `npm run voice:social`, `npm run voice:eval`) and documented the local editorial aide workflow in `docs/WRITER_WORKFLOW.md`.
- Evaluated **Round 5 MoE 26B-A4B** adapter (`adapters/gemma-4-26b-ryan-voice-v5`) on the 48-item held-out suite: 12/48 clean items (25.0%, 95% CI [15%–39%]), passing G-AI-TELLS (98%), G-EMDASH (96%), and G-ANNOUNCE (96%).
- Added **Apple Silicon Metal Hardware & Concurrency Rules** (`AGENTS.md`, `README.md`) enforcing strictly serial execution of local ML fine-tuning and evals, with automated `pgrep` pre-flight guards in `scripts/run_r5_moe.sh` and `scripts/run_r5_dense.sh`.
- Added **Dense 31B Round 5 Memory Optimizations** (`experiment/voice-ft/config_r5_dense.yaml`) tuning `max_seq_length: 1280` and `num_layers: 20` to prevent unified memory exhaustion and activation spikes during local training.
- Built `scripts/voiceeval/`, a grading harness for local voice-model output, closing the three gaps named in "Can I Build an AI Agent That Doesn't Write Slop?":
  - **48-item held-out suite** (`experiment/voice-ft/eval/heldout.jsonl`), up from 6 (Edit 14, Critique 9, Draft 8, Headline 6, OOD 6, Present 5). Every item carries a `why` field naming the failure it targets. `scripts/voice_eval.py leakage` proves zero 8-word shingle overlap with the 221-example training set, and `run` refuses to proceed on leakage without `--allow-leakage`.
  - **An edit-delta grader** that grades whether an edit changed anything. An edit fails in three directions: `G-EDIT-DELTA` (did nothing), `G-EDIT-PRESERVE` (threw the facts away), `G-EDIT-TARGET` (the word the brief said to remove survived), plus `G-EDIT-RESTRAINT` for rewriting prose that was already fine. `must_remove` terms are excluded from the preservation floor so the two checks cannot contradict each other.
  - **A citation resolver** (`scripts/voiceeval/citations.py`) that fails the run on an invented source. Round 4's `arxiv.org/abs/24606.24282` is rejected with the network off, because arXiv IDs are `YYMM.NNNNN` and `2460` is not a month. Online resolution is deliberately asymmetric: 404/410 is `invented` and errors; a timeout, DNS failure, or publisher 403 is `unknown` and warns. A link is never marked `ok` because the check could not run.
- Added `scripts/lib/voice-lexicon.json` as the single source of truth for hype, announcement, AI-tell, and scaffold patterns, read by both `scripts/lib/content-rules.mjs` (published prose) and `scripts/voiceeval/lexicon.py` (model output), so the site linter and the model graders cannot drift.
- Added repetition, truncation, typo, fabricated-number, abstention, and headline-slot graders; pass rates are reported with a 95% Wilson interval, which reports 1/6 as `[3%, 56%]`. Findings are listed individually and never averaged into a score.
- Added `scripts/voiceeval/judge.py`, an advisory LLM-as-judge that never sets the exit code: every verdict must quote a literal span (verdicts whose quotes are not in the draft are downgraded) and pairwise runs both orders, returning `no_preference` unless the winner survives the swap.
- Added `scripts/test/voiceeval_test.py`, 52 stdlib `unittest` cases pinned to the real round-4 outputs, plus restraint cases that must not fire. `npm run test:voice`.
- Added `experiment/voice-ft/config_r5.yaml` and `config_r5_dense.yaml` (20-step warmup and cosine decay to 1e-6, the most likely fix for round 4's repetition loops) and npm scripts `test:voice`, `eval:grade`, `eval:citations`, `eval:leakage`.

### Changed
- Applied Round 6 Gemma 4 31B Dense local copyeditor reviews in Ryan's voice across all 5 published public Field Notes (`builder-platforms-grow-by-owning-the-agent-loop.md`, `devex-is-a-growth-discipline.md`, `fine-tuning-was-the-easy-part.md`, `loop-engineering-coding-agent.md`, `the-model-that-picks-your-platform-doesnt-write-the-code.md`), tightening active first-person phrasing, replacing corporate abstraction with concrete developer tasks, removing em-dashes, and sharpening community discussion endings.
- Refined and updated `portfolio/content/writing/can-i-build-an-ai-agent-that-doesnt-write-slop.md` with empirical findings, architectural design insights, and local workflow routing:
  - Synthesized system design principles (masked prompt loss, 100–250 word micro-pairs, surgical edit pairs, multi-dimensional grader bounds, offline arithmetic citation checks).
  - Contrasted Gemma 4 31B Dense (35% clean pass rate, 100% fact retention, zero repetition loops, 55% fewer echoes) against Gemma 4 26B-A4B MoE (~2.5s latency, 3.2x faster on Apple Silicon Metal).
  - Articulated the core divide: stylistic register transferred cleanly, but editorial judgment remains human-owned.
  - Documented practical dual-model local routing and the 4-step local writing and verification loop.

### Fixed
- Fixed `scripts/generate-ft-dataset.py` comparing `content_type == "talk"` against a corpus that labels talks `"talks"`, which meant the **Present task produced zero training examples across all four rounds** while the README claimed four. Present prompts were being evaluated against a model that had never seen one. Now 8.
- Stopped `scripts/generate-ft-dataset.py` overwriting `experiment/voice-ft/eval/prompts.jsonl` on every run, which made the held-out set a function of the training set. It now reports leakage against the held-out suite and exits non-zero on overlap instead of writing to it.
- Fixed `NUMBER_RE` in the fabricated-number grader using a trailing `\b`, which never matches after `%`, so `40%` was invisible to the check. Same bug fixed in the `must_remove` / `must_preserve` term matcher.
- Stopped the lexicon's `abstain` category being graded as a lexical violation. A match there is the good outcome; it is scored by the citation grader.
- Fixed Giscus comment widget layout constraints on portfolio field notes by setting an explicit `100%` width and a `400px` `min-height` on the iframe, preventing height collapse or squished rendering on narrow viewports.

### Added
- Added interactive **Voice & Editorial Studio** web app (`/voice-studio/`, `demos/voice-studio`) providing a blind evaluation arena (Model Alpha vs Model Beta), real-time stylistic rhythm and buzzword analysis, a voice memo scrubber, and 1-click JSONL pair export for local fine-tuning datasets.
- Created automated local evaluation harness (`scripts/eval_local.py`) testing base models and LoRA adapters on Apple Silicon Metal across held-out task prompts, measuring sentence length variance, zero em-dash compliance, corporate buzzword suppression, and unprompted metric hallucination.
- Implemented 4-round QLoRA fine-tuning progression on Apple Silicon Metal via MLX for Gemma 4 26B-A4B:
  - **Round 1:** 159 examples, full-sequence loss ($r=8, \alpha=20$, 468 iters, 36.8 GB RAM), converging loss from 11.905 down to 0.437. Identified prompt template replication caused by unmasked prompt loss.
  - **Round 2:** 159 pre-chunked examples ($\le 850$ words) with `--mask-prompt` (completion-only loss, $r=16, \alpha=32$, 250 iters, accum=4), dropping peak memory by 13 GB to 23.8 GB and eliminating prompt replication.
  - **Round 3:** 159 pre-chunked examples, 100 iters (2.5 epochs, $lr=5\text{e-}5$, accum=2, 29.8 GB RAM), identifying the goldilocks adaptation window preserving stylistic flexibility without mode collapse.
  - **Round 4:** 218 paragraph-level micro-pairs (111 Edits, 54 Drafts, 30 Critiques, 19 Headlines) with native chat template (150 iters, $lr=8\text{e-}5$, accum=2, 24.5 GB RAM), achieving 0 metric hallucinations, 0 em-dashes, and natural sentence length standard deviation (6.4–7.9 stdev).
- Committed reproducible training data, dataset generator (`scripts/generate-ft-dataset.py`), held-out evaluation suite (`experiment/voice-ft/eval/prompts.jsonl`), ephemeral evaluation runner (`scripts/run_ephemeral_eval.py`), and on-demand assistant/subagent CLI (`scripts/ryan_voice.py`) for the Gemma 4 26B-A4B voice fine-tuning experiment.

### Changed
- Rewrote the voice fine-tuning Field Note as "Can I Build an AI Agent That
  Doesn't Write Slop?"
  (`portfolio/content/writing/can-i-build-an-ai-agent-that-doesnt-write-slop.md`, renamed from
  `why-i-fine-tuned-a-26b-model-on-my-laptop-instead-of-prompting-frontier-apis.md`
  with an alias redirect). The note now answers its own question against the six
  retained held-out results: register transferred on all six, judgment failed on
  five, including an invented arXiv ID. It opens on why prose is the harder case
  (code ships into compilers, type checkers, tests, and a runtime; a paragraph
  ships into a person), lands on the two jobs that survived (rough first drafts
  from dictation, and editing copy I already wrote), and stays in first person
  throughout. Replaced the fabricated University of Michigan statistics
  (*Dhillon et al., 2026*, "82.7%", "62%") with the real preregistered study,
  [arXiv:2510.13939](https://arxiv.org/abs/2510.13939), and its reported odds
  ratios of 0.16 prompted and 8.16 fine-tuned. Cut the Voice & Editorial Studio
  section and deleted `portfolio/static/img/writing/voice-studio-ui.jpg`, an
  AI-generated screenshot of an interface that was never photographed. Rebuilt
  all three inline SVGs at 1200x675 around the argument (code has graders, gates
  in front of judgment, register versus judgment) and regenerated the share card,
  which had been carrying another post's artwork.
- Stopped counting URLs toward `W-STOCK-PHRASE` in `scripts/lib/content-rules.mjs`.
  Three notes linking the same repo file is evidence, not boilerplate, so link
  targets are stripped before shingling. Covered by a new case in
  `scripts/test/check-content.test.mjs`.
- Wrapped `pre` blocks below 640px in `portfolio/style.css` so a command longer
  than the phone reading column wraps instead of opening a horizontal scroll
  gutter inside the article.
- Integrated the local Gemma 4 runner (`scripts/gemma-local.sh` and `scripts/local_gemma.py`)
  into `.agents/skills/portfolio-review/SKILL.md` as an automated voice and cadence critique
  step in the maker/checker loop, with full 4096-token generation support.
- Corrected the local-runner attribution in `LEARNINGS.md`: the review pass that
  produced the PR #212 edits ran the base model steered by `SYSTEM_PROMPT`, not
  the tuned adapter. `scripts/local_gemma.py` calls `mlx_lm.load()` with no
  `adapter_path`, and the `ryan-voice-gemma-4-26b-v1` adapter has never run
  locally.
- Refined writing and voice across all public and draft Field Notes using local Gemma 4 26B-A4B editorial review, stripping academic rhetorical question openings, aligning narrative flow to growth-backwards framing (Result $\rightarrow$ Shipped $\rightarrow$ Lesson), enforcing 0 em-dashes, and varying closing CTAs to achieve 0 stock phrase collisions.
- Added 1-command local Gemma 4 runner (`scripts/gemma-local.sh` and `scripts/local_gemma.py`) powered by Apple Silicon MLX and Metal acceleration with gitignored local weight caching in `models/`.
- Updated the Loop Engineering coding agent operating contract (`agent-scripts/coding-agent-loop/SYSTEM_PROMPT.md`), role overlays (`roles/`), and public Field Note (`portfolio/content/writing/loop-engineering-coding-agent.md`) with Practical Loop Engineering best practices:
  - Formally codified the loop taxonomy across five primitives: single-turn agentic loops, goal-based loops with deterministic finish lines, interval loops, proactive cloud routines, and composed loops with parallel worktrees and adversarial judge review.
  - Enforced the discipline of keeping human architectural judgment, adding explicit accidental complexity guards against bloated solutions.
  - Enforced strict author-verifier separation, requiring an independent verifier subagent to validate empirical outcomes.
  - Integrated the 4-step frontend change verification standard (dev server, control interaction with visual proof, zero console errors, performance/Core Web Vitals trace).
  - Added 3-strike loop spinning limits on unchanged commands and progress requirements (aborting when two consecutive turns yield zero metric improvement).
- Rebuilt “I Fine-Tuned the Model Before I Built the Test” around the two
  artifacts the original story missed: a wrong billing label and an evaluator
  that never called a model. The note removes unsupported scores, the false
  four-times billing hook, and report-style formatting; it now explains the
  trace mechanics through one real case while restoring the original argument:
  context steers a run, post-training changes learned behavior, and distribution
  is the harder developer-platform problem. A new evidence-bounded pyramid,
  three forensic visuals, the social copy, evidence ledger, and
  publication-review loop carry the same standard without exposing generation
  context on the canvas.
- Rewrote four separate Field Notes around the evidence each one can actually
  show: a retained 2/4-to-4/4 editorial trial, an unmeasured routing policy, a
  17-scenario operating contract, and one public Code Assist retrieval trace.
  Updated their artifact and social graphics to carry the same bounded claims,
  and kept the Code Assist launch card as its own entry.
- Consolidated open Dependabot dependency updates across demo apps into a single PR (upgrading `vite`, `lucide-react`, `postcss`, `@types/react`, `@types/google.maps`, `@playwright/test`, `terra-draw`, `typescript`, `@deck.gl/google-maps`, `@deck.gl/layers`, `@vitejs/plugin-react`, and `vitest`), superseding PRs #164, #165, #166, #167, #168, #172, #173, #174, #175, #176, #177, #178, #179, #180, #181.

### Security
- Documented and enforced the Lab gateway's key boundaries, CSP assumptions,
  conservative per-IP and process-wide daily Maps/Gemini ceilings, bounded
  limiter memory, privacy-limited analytics, and production Grounding Lite
  configuration.
- Added a same-origin, BYO-key Gemini gateway for Hairstyle AI Studio. Visitor
  keys stay in React memory, pass transiently in a request header, and are
  never stored or included in analytics. The gateway validates image data and
  prompt bounds, opts out of Gemini interaction storage, sanitizes provider
  errors, and applies separate per-IP text and image rate limits.
- Added a Content-Security-Policy to every gateway response. The portfolio gets a tight `default-src 'self'` policy allowing only the analytics and comments origins it actually uses; the three Google Maps Platform demos get Google's documented Maps allowlist, scoped per app so the looser policy never applies to pages that do not need it. `frame-ancestors 'self'` supersedes `X-Frame-Options`, which stays for older browsers. Inline scripts still require `'unsafe-inline'`: the static HTML is built by a different process than the one serving it, so there is no request-time nonce to bind.
- Stopped the subscribe endpoint from clearing a contact's global `unsubscribed` flag when the address already exists. A 409 from the mail provider only means the address is known, not that the person wants back in, so forcing the flag to false let anyone who knew an address silently re-subscribe someone who had opted out. Repeat submissions now only re-opt into the topic and segment.
- Added the same-origin check the writer endpoints already had to the Strava OAuth POST routes, and gave the three previously unlimited writer endpoints (`save`, `review`, `social`) rate-limit policies.
- Pinned the Cloud Run service to `--max-instances 1`. The gateway's in-memory per-IP rate limiters (private-demo auth brute-force, and the spend limits in front of Isochrones, Gemini, and Resend) are only correct on a single instance, but the deploy passed no instance cap and Cloud Run's default is 100, so under load every limit silently became per-instance. Also pinned `--concurrency`, `--memory`, and `--cpu` at their current defaults so a platform default change cannot raise cost or dilute the limits again.

### Added
- Fine-tuned Gemma 4 26B-A4B on Ryan Baumann's published writing across 5 core task types (Draft, Edit, Critique, Headline, Present). Added `scripts/ryan_voice.py` as an on-demand lifecycle manager and copy review tool that can spin up the Vertex AI endpoint for interactive reviews or subagent workflows and cleanly spin down to zero idle cost.
- Released Real World Reasoning Agent as a first-party open-source Fieldwork Lab from the explicitly authorized private snapshot at `68e8c34547066a984ccb97f5b587caeb97561ec1`. The reviewed source, tests, eval fixtures, guarded Maps/Gemini proxy logic, and provenance now live under `demos/real-world-reasoning-agent/`; the old repository's visibility and settings were not changed.
- Imported Hairstyle AI Studio from its public upstream repository at
  `9ea2c0f31e5e1d252220ede6731b655bf2fb8fba`, hosted it at
  `/hairstyle-ai-studio/`, and placed it third in the homepage Labs order.
- Added privacy-limited analytics for the makeover funnel, a memory-only
  bring-your-own-key setup, explicit opt-in style recommendations, and gateway
  coverage for validation, model routing, stateless requests, and provider
  failures.
- Added a release-ready social update draft for Hairstyle AI Studio, centered
  on its explicit recommendation step, one-call makeover path, and improved
  mobile selection flow. The existing merge-time Buffer workflow now accepts
  validated one-off release drafts and stages them for approval without
  publishing.
- Added a follow-up Buffer draft for the five-free-generations tier and the
  corrected personal-key fallback. It remains editable and unpublished.
- Added frozen development/selection eval suites for responsive design,
  portfolio content/design/review, Google Maps Platform, and the skill
  improvement workflow. The deterministic gate now validates eval ownership,
  object shape, IDs, split labels, required expectations, and both development
  and selection coverage.
- Added a complete local-skill evidence audit over all 350 reachable commits,
  all 45 learning entries, the changelog, current code, tests, and live Maps
  skill sources, with explicit promote/already-enforced/document/stale
  dispositions.
- Added a SkillOpt-inspired validation protocol to the Loop Engineering Coding
  Agent: a fixed development/held-out case split, repeated-trial evidence
  requirements, strict held-out improvement gate, and a repository-learning
  retrieval regression case. This is local, reviewable prompt evaluation; it
  does not harvest agent transcripts or send repository history to a provider.
- Added the repository-local `skill-improvement-loop` skill and `npm run
  skills:improve` gate for validating local skill metadata before committing
  agent-skill or instruction changes.
- Completed frontmatter for the responsive-design skill and aligned the
  portfolio-review Codex adapter with its vendor-neutral manifest, so the new
  skill gate can validate every local skill consistently.
- Added `llms.txt` and per-note markdown mirrors (`/writing/<slug>/index.md`) to the build, so answer engines and coding agents can read the site without paying to parse HTML. Both follow the same publish filters as the sitemap and are omitted from the private writer build.
- Hardened the RSS feed with an `atom:link` self reference, `language`, `lastBuildDate`, and full `content:encoded` bodies rendered by the same markdown renderer the detail pages use, with relative URLs absolutized.
- Added `lastmod` to the sitemap's homepage and collection index entries, `BreadcrumbList` JSON-LD and `mainEntityOfPage`/`keywords` on detail pages, and `og:locale` plus scheme-aware `theme-color` tags read from the stylesheet rather than hardcoded.
- Added `STRAVA_AVATAR_HOSTS` allowlist and `athleteAvatarUrl()` in `strava-explorer` to safely validate athlete profile URLs against allowed CDNs.
- Added gateway test coverage verifying that all external image, font, and avatar hosts loaded by demo apps are permitted by their respective CSP policies.

### Changed
- Consolidated the pending Dependabot updates across Atlas, Hairstyle AI
  Studio, Strava Explorer, Isochrones, and Air Quality Map, including the
  required Tailwind 4 PostCSS compatibility update for Hairstyle AI Studio.
- Reduced CI/CD duplication so pull requests compile the complete application
  once in the deployable Docker image, while package jobs retain isolated lint
  and unit tests. Main-branch pushes now rely on the production Cloud Build
  instead of rebuilding the same container in GitHub Actions, and Cloud Build
  reuses the last successful image as an inline BuildKit cache. The historical
  required smoke-check name remains as a lightweight gate over the Docker job
  so branch protection does not wait for a removed status.
- Reworked Hairstyle AI Studio's Gemini access to match the proven hosted-plus-BYOK pattern: each client IP receives five successful image generations per UTC day, recommendation analysis stays outside that spend cap, and a validated memory-only personal key bypasses the shared allowance while retaining a separate abuse guard. The UI now opens directly into the studio, shows remaining free generations, and distinguishes shared exhaustion from personal-key provider quota.
- Updated Hairstyle AI Studio to current compatible dependencies with a clean
  audit, routed optional recommendations to `gemini-3.5-flash-lite`, retained
  `gemini-3.1-flash-lite-image` for image-capable generation, and replaced
  model-generated titles with local four-word titles so a normal makeover uses
  one model call instead of three.
- Refined the Hairstyle AI Studio funnel with touch- and keyboard-selectable
  style cards, truthful loading status, explicit photo-analysis consent,
  responsive safe-area handling, reduced-motion behavior, system fonts, and
  clearer privacy and error states. Added visible routes back to Fieldwork and
  linked source code to the app's canonical directory in the Fieldwork
  repository. Recommendations no longer infer demographic attributes, and
  cancelling a generation now aborts the in-flight Gemini request instead of
  only dismissing the browser's wait state.
- Removed 6.73 MiB of unused imported raster duplicates and aligned saved/shared
  result filenames with their returned image MIME type.
- Refined six local skills with verified gaps from repository history:
  interaction-state distinction and mobile map viewport/gesture rules,
  canonical scheduled-publication parity, embedded-SVG theme propagation,
  controlled browser/CSP diagnosis, current Maps 3D marker composition and
  Places/CSP boundaries, and a bounded protocol for repository-wide skill
  audits. Writing, presenting, and the externally maintained infographic skill
  were left unchanged after explicit no-change review.
- Enhanced `strava-explorer` activity sport type resolution with title pattern matching and added a distinct trail run emoji (`🏃🌲`) to both activity selection dropdowns and the stats panel header.
- Updated `demos/isochrones` Places UI Kit integration (`gmp-place-details` and `gmp-place-autocomplete`) to use dark color scheme (`color-scheme: dark`) and dark Material theme variables (`--gmp-mat-color-surface`, `--gmp-mat-color-on-surface`, `--gmp-mat-color-primary`), matching the dark aesthetic of the app and map InfoWindow.
- Updated `gateway/lib/staticFiles.js` `CSP_MAPS_DEMO_DIRECTIVES` to include `https://*.ggpht.com` under `img-src` (allowing Google Places photos and avatar thumbnails) and `https://*.gstatic.com` / `https://*.googleapis.com` under `style-src` for Maps demo applications.
- Strava Explorer mobile and marker pass: the bottom-sheet drawer opens taller (peek 24% / half 64% of the viewport, up from 18% / 56%) so the onboarding CTA and the player controls are reachable without a second drag. The rider marker is now a sport-aware SVG advanced marker — 17 sport variants (road/mountain/gravel/e-bike, run/trail run, hike, walk, ski, snowboard, swim, paddle, and a fallback) drawn as a high-contrast pin (white halo, saturated body, near-black outline and glyph) that reads against satellite imagery, sized in screen pixels via `sizePreserved` and pinned above basemap labels with `collisionBehavior: REQUIRED_AND_HIDES_OPTIONAL` so it can no longer be culled. Route start/finish and photo markers get the same collision treatment at lower priority. Photo popovers were rebuilt as a card with a fixed-aspect media frame (no layout shift), skeleton and error states, tap-to-toggle cover/contain, caption and date, and gallery navigation by buttons, dots, arrow keys, and swipe.
- Updated `followCamera.js` in `strava-explorer` to maintain camera update rates, altitude clamping (240 m/s), heading yaw rate (95 deg/s), and LERP smoothing frame-rate-independently using `frameSeconds` delta time.
- Fixed follow-camera route tracking by storing caller source array identity (`followCameraSourceCoords`), preventing pause-and-play actions from silently restarting tours from the trailhead.
- Converted the Labs preview screenshots and the two inline essay diagrams to WebP, cutting the Labs page from 3.29 MB of images to 269 KB. The build learned to read WebP dimensions so images keep their explicit width and height and the layout stays stable. The original JPG/PNG files stay as generation sources for the social cards, which composite them at a larger size than the WebP renditions carry.
- Gated the hourly scheduled deploy on whether a `publishAt` timestamp has actually come due since the last successful run. The cron trigger exists only to make scheduled posts go live, but it rebuilt and redeployed the container every hour regardless, roughly 720 no-op image builds a month. Pushes to `main` and manual dispatches still always deploy, and every failure path (missing deploy history, unparsable timestamp, unexpected error) reports "due" so an extra build is possible but a missed publish is not.
- Updated the portfolio homepage: simplified the role title to "DevX at Google Maps Platform", tightened the intro sub headline around AI products and growth, and further reduced vertical padding between the hero section and the first content block.
- Refined the homepage hero section by removing redundant call-to-action buttons (Read Field Notes, Selected Work, Contact) to embrace a cleaner, content-first layout, and tightened the vertical whitespace between the hero introduction and the Field Notes list.
- Applied UI/UX layout enhancements: increased macro whitespace around hero and main sections, implemented responsive typography scaling for headers and stats. Card interaction stays the documented border accent and 2px lift.
- Updated SSG sorting logic for Field Notes, Labs, and Selected Work. All collections now default to chronological order globally. The homepage logic now supports pinning a specific entry (via `order` metadata) for all three sections while correctly rendering the newest remaining entries automatically.
- Fixed theme-aware SVGs failing to respond to explicit light/dark toggles by injecting `color-scheme` into the host `html[data-theme]` block, bypassing system-level media queries on `<img>` tags.
- Updated `infographic-agent` skill, documentation, CLI wrapper, and prompt metadata to use `gemini-3.6-flash` for the research orchestrator (standardizing Flash on 3.6 while Flash-Lite uses 3.5).
- Updated `AGENTS.md` to document the primary `google-maps-platform` skill, `frontend-responsive-design`, `infographic-agent`, and repository-specific `portfolio-*` skills under Local Skills.
- Rewrote the "The Model That Picks Your Platform Doesn't Write the Code" Field Note to open on the cheap-execution stakes (GLM 5.2, Kimi K3) and the moat question, cut AI-tell phrasing, and replaced its two templated flow diagrams with bespoke per-post art (a one-decides-many-build asymmetry header and a descending-tier staircase). Recorded the copy-and-image taste rules in the portfolio-writing skill and LEARNINGS.
- Showed four Field Notes on the homepage (one featured plus three) so a new post no longer pushes an entry off the page.

### Fixed
- Kept production secret scanning strict without treating the public
  `@google/genai` SDK's OAuth schema field name as a leaked credential. The
  smoke test now requires a value-shaped `client_secret` assignment before
  failing, matching the container smoke scanner.
- Added the missing canonical and Open Graph URLs to the Real World Reasoning
  Agent page so production metadata verification recognizes
  `https://ryanbaumann.dev/real-world-reasoning-agent/` as its sole owner.
- Restored the Strava 3D Explorer, which stopped loading rides after the Content-Security-Policy shipped. Only the OAuth exchange and the photo proxy are same-origin `/api/strava/*` calls; the demo reads activities, activity detail, streams, and photo metadata straight from `https://www.strava.com/api/v3` in the browser, and the Maps allowlist has no Strava origin in `connect-src`, so every read was blocked and the app showed "Failed to fetch activities". The demo now gets its own policy, `"csp": "maps-strava"` in apps.json: the Maps policy plus the Strava API origin in `connect-src` and the two image hosts it loads without the proxy (the athlete avatar, and the placeholder photos in the signed-out demo tour) in `img-src`. The other Maps demos and the portfolio are unchanged and carry no Strava origin. Policies are now composed from directive maps instead of copy-pasted strings, so a per-app relaxation can only widen a directive the base policy already declares.

### Removed
- Removed Hairstyle AI Studio's redundant Express server, standalone Docker
  deployment, stale secret-based deployment docs, unused model helper scripts,
  and raw duplicate source images. The upstream commit remains the recoverable
  provenance source.
- Cleaned up `.agents/skills/` by removing redundant or globally available skills (`geocoding-api-web-api`, `google-maps-environment-apis`, `google-maps-js-2d`, `google-maps-js-3d`, `maps-javascript-api-javascript`, `places-api-web-api`, `pollen-api-web-api`, `setup-local-environment`, `weather-api-web-api`).

## [1.0.0] - 2026-07-15

### Added
- Initial public release of the Ryan Baumann portfolio and demo lab.
