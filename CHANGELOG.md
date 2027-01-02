# CHANGELOG — Study with Elysia

## 2026-12-30

- Phase 0: audited empty repository (`AGENTS.md`, `PROMPT_TO_AGENT.md` only), initialized local Git repository with `.gitignore`, recorded owner decisions for §17 #1, #4, #5, #6 and infra/repo constraints in `PROJECT_STATUS.md`.
- Added initial engineering documentation: `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `README.md`.
- Selected Firebase Authentication (Spark) for zero-cost strong password hashing outside the 10 ms Workers Free CPU budget; designed email-provider abstraction with password reset disabled until a verified domain is available; Elysia AI defaults to a deterministic unavailable state with no paid API usage.

## 2026-12-30 — Phase 1 vertical slice

- Added React 19 + TypeScript + Vite + Tailwind CSS 4 SPA with Vietnamese UI: login, register, forgot-password (explicit unavailable state), dashboard, account settings, responsive shell, brand and design tokens from `AGENTS.md` §4.
- Added Hono 5 Cloudflare Worker API with `jose` Firebase ID token verification (Google X.509 certs, cached, pinned issuer/audience), D1/Drizzle repository, server-side user provisioning, role/status enforcement, security headers, per-IP token-bucket rate limiting and unified JSON error envelope.
- Added migration `migrations/0001_init.sql` (`users`, `user_profiles`, `auth_events`), `wrangler.jsonc`, `tsconfig*.json`, ESLint, Vitest.
- Public Firebase Web identifiers are served by `GET /api/config`; removed the obsolete `.env.example` so no keys are placed in frontend env variables or bundles.
- Verified via typecheck, ESLint, 19 Vitest tests (unit + integration), Vite build, `wrangler deploy --dry-run`, local D1 migration and local Wrangler HTTP smoke tests.
- Deployed to Cloudflare Workers Free at `https://study-with-elysia.elysiaa27.workers.dev` with remote D1 migration and four Firebase public identifiers stored as Worker secrets. Added SVG favicon.
- Ran real E2E on production with labelled test accounts: register → dashboard → persist daily goal → change password → logout → login. Fixed a registration race that overwrote the display name with the email prefix, and added D1 `auth_key_cache` plus a Web Crypto verifier to reduce cold-start CPU.
- Optimized Worker cold-start CPU without weakening security: replaced runtime Drizzle ORM with prepared D1 SQL and Zod with dependency-free shared validators (`src/shared/schemas.ts`), added isolate `CryptoKey` caching. Worker bundle shrank from 1,037 KB to 73 KB (19 KiB gzip). Median CPU dropped to 4–6 ms; occasional cold-isolate spikes of 10–16 ms remain. Owner chose to accept this residual risk on Workers Free (§17 #4).
- Published repository publicly at `https://github.com/Capieee/study-with-elysia`.
- Recorded §17 #2 (HSK 3.0 + placement) and #3 (CVDICT + self-authored HSK 1).
- UI polish with `ui-ux-pro-max` while preserving `AGENTS.md` §4 brand: contrast-safe accent `#A8556E` (5.01:1 on white), 44–48 px touch targets, visible focus rings, `prefers-reduced-motion`, on-blur inline validation, loading spinners, inline SVG icons, honest HSK 3.0 9-level roadmap preview on Dashboard, responsive verified at 375/768/1440 px.

## 2026-12-30 — Phase 2 slice 1

- Verified CVDICT license at source (`ph0ngp/CVDICT`, CC BY-SA 4.0) and added `ATTRIBUTION.md` with share-alike notice and machine-translation quality caveat.
- Added migrations `0003_content.sql` (courses, levels, units, lessons, vocabulary, grammar, favorites, search history; `syllabus_version` on HSK-tagged rows), `0004_seed_lexicon.sql` (65 self-authored + 1,500 CVDICT entries) and `0005_seed_expansion.sql` (359 beginner compounds incl. `你好`) → 1,882 lexicon entries.
- Added indexed/paginated Chinese–Vietnamese dictionary API and UI with Han prefix, toneless/numbered Pinyin prefix and Vietnamese substring search, HSK/source filters, favorites, search history, detail panel, Courses page, and admin-only content writes.
- Fixed mobile nav overflow at 375 px. Verified with typecheck, lint, 29 Vitest tests, build, production deploy and real browser E2E on dictionary/courses.
- Evaluated Groq free models for Elysia AI (documented, not activated).

## 2026-12-31 — Phase 2 slice 2

- Fixed auth regression: Google X.509 certificate conversion failed once cached keys expired; verifier now loads Google's JWK endpoint directly (`service_accounts/v1/jwk/securetoken@...`) with regression test.
- Added migrations `0006`/`0007` (later superseded by official content), Grammar search/detail/bookmarks and lesson preview.

## 2026-12-31 — Official HSK content + Flashcards SRS

- Owner required teaching content from official HSK/verified Chinese sources only. Imported official **HSK 3.0 考试大纲** (CLEC 2025-11, chinesetest.cn) via `scripts/import-official-hsk3.py`: 10,937 unique official vocabulary entries + 921 grammar outline entries, Vietnamese meanings joined from CVDICT (CC BY-SA 4.0, `ATTRIBUTION.md`). Removed all self-authored seeds and the self-authored placement assessment. Fixed Pinyin search normalization for official words (e.g. `ni3 hao3` → 你好).
- Added Phase 4 flashcards with server-side SM-2 scheduling (`0012_srs.sql`), persisted review logs, retention stats and browser `zh-CN` TTS playback; 33 Vitest tests, E2E and production deploy verified.

## 2027-01-02 — Elysia branding, Phase 3 Dashboard, frontend isolation

- Used `elysia_icon.jpg` for brand logo, favicon, profile avatar and a compact Elysia bot launcher/panel (honest unavailable state, no simulated replies).
- Added `/api/dashboard` and redesigned Dashboard with persisted metrics + written definitions; no fabricated streak or study time.
- Hardened frontend/backend isolation: opaque public source codes (`hsk`/`cvdict`), removed deployment hints from user-facing messages, added `scripts/check-client-leaks.mjs` to the build so any SQL/secret/backend identifier in `dist-client` fails the build.

## 2027-01-03 — Workers decision + official HSK 1 practice

- Verified Cloudflare Pages vs Workers + Static Assets: Pages Functions run on the same Workers runtime with the same 10 ms Free CPU cap; official guidance recommends Workers for full-stack. Kept current architecture.
- Fetched only 2 official HSK 1 sample PDFs (~535 KB) from chinesetest.cn's 395 MB ZIP via HTTP Range; imported official reading Part 4 (Q36–40, `0013`) + Part 2 matching (Q26–30, `0014`/`0015`) = 10 official questions with answer key, server-side scoring, persisted attempts, and `/practice` UI; E2E 10/10 passed with 0 console errors.

## 2027-01-03 — Phase 5 YouTube Learning Studio

- Added `0016_video_studio.sql`, VTT/SRT parser with unit tests, and `/video` UI: official `youtube-nocookie.com` embed with JS API, user-uploaded subtitles only (`provenance='user_provided'`), active-cue highlight, click-to-seek via postMessage, timestamped notes, ownership checks and CSP frame-src update. E2E passed with 0 app console errors.
