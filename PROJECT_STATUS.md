# PROJECT_STATUS — Study with Elysia

**Last updated:** 2026-12-30
**Current phase:** Phase 0 ✅ · Phase 1 ✅ · Phase 2 ✅ · Phase 3 ✅ · Phase 4 ✅ · **Phase 5 (YouTube Learning Studio with user-provided subtitles) ✅** · Phase 6 (partial: 10 official HSK 1 reading questions); Phase 7 AI pending approval. Repository public at `https://github.com/Capieee/study-with-elysia`; web live at `https://study-with-elysia.elysiaa27.workers.dev`.
**Official name:** Study with Elysia. UI language: Vietnamese. Learning language: Simplified Chinese (extensible to Traditional).

## 1. Audit result (Phase 0)

- Starting state: new project. Repository root contained only `AGENTS.md` and `PROMPT_TO_AGENT.md`; no source code, no Git repository, no Cloudflare/Wrangler config, no database migrations, no dependencies, no `.env*`.
- Toolchain on the development machine: Node `v26.15.0`, npm `11.3.0`, Wrangler `4.177.0`.
- Cloudflare account: exists; custom domain: not yet owned.
- Git repository: initialized locally on `main`, private, no remote configured.

## 2. Completed milestones

| Phase | Milestone | Evidence |
|---|---|---|
| 0 | Repository audit, decision log, architecture/data/API/security/testing/deployment documentation, Git initialization | `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `README.md`, `.gitignore`, local commit `d25ddee` |
| 1 | React/Vite/Tailwind SPA, Hono Worker, D1 migrations, Firebase ID token verification, server-side user provisioning, protected routes, profile persistence, password change, security headers, rate limiting, deploy to Workers Free, E2E with real Firebase accounts, §6.2 CPU measurement, UI polish, public repo | `src/`, `migrations/0001_init.sql`, `migrations/0002_auth_key_cache.sql`, `wrangler.jsonc`, `tests/`; command outputs in §7 |
| 2 (slice 1) | Content schema with `syllabus_version`, 1,882 starter lexicon entries, indexed/paginated Chinese–Vietnamese dictionary with toneless/numbered Pinyin search, favorites, search history, HSK 3.0 9-level course shell, admin-only content writes, attribution | `migrations/0003_content.sql`, `0004_seed_lexicon.sql`, `0005_seed_expansion.sql`, `ATTRIBUTION.md`, `scripts/generate-seed.mjs`, `scripts/generate-expansion.mjs`, `src/server/db/contentRepository.ts`, `src/server/routes/content.ts`, `src/client/src/pages/DictionaryPage.tsx`, `CoursesPage.tsx` |

## 3. Current work

Latest: Phase 5 YouTube Learning Studio shipped — official `youtube-nocookie.com` embed with JS API, user-uploaded VTT/SRT cues parsed & persisted (`provenance='user_provided'`), active-cue highlight, click-to-seek via postMessage, notes, strict 11-char video ID validation and 200 KB subtitle limit; E2E passed with 0 app console errors.

Evaluated Cloudflare Pages vs Workers + Static Assets — Pages Functions share the same Workers runtime/10 ms CPU Free limit and Cloudflare recommends Workers for full-stack, so no migration (documented in ARCHITECTURE.md). Applied `elysia_icon.jpg` as brand logo, favicon, profile avatar and Elysia bot launcher; Dashboard uses persisted metrics; client leak-check enforces backend isolation. Imported 10 official HSK 1 sample questions (reading Q26–30 + Q36–40) via HTTP Range from chinesetest.cn's 395 MB ZIP (only 2 PDFs, ~535 KB downloaded) with server-side scoring and persisted attempts.

Owner directed that all teaching content MUST come from official HSK and verified Chinese sources, not self-authored. Replaced all self-authored seeds and removed self-authored placement questions: official **HSK 3.0 考试大纲** (CLEC, 2025-11) imported via `scripts/import-official-hsk3.py` → **10,937 unique official vocabulary entries** (CVDICT Vietnamese glosses, CC BY-SA 4.0) and **921 official grammar outline entries**, `is_official = 1`, `syllabus_version = '3.0'`. Fixed auth regression (expired cached Firebase keys → Google JWK endpoint). Added server-side SM-2 flashcards + review logs + browser `zh-CN` TTS audio (Phase 4). Groq free evaluated but not activated.

## 4. Technical decisions (§17 answers and architecture)

| # | Decision | Recorded | Notes |
|---|---|---|---|
| §17 #1 | **MVP = Phases 1–7** | 2026-12-30 | Owner chose full scope. Phase 5 uses user-provided subtitles only (§6.3); Phase 7 runs a deterministic fallback with no paid API (§3.12). |
| §17 #2 | **HSK 3.0 + placement** | 2026-12-30 | Owner chose the option optimal for both experienced Chinese learners and complete beginners: HSK 3.0 (2025, 9 levels) with a placement assessment so advanced learners jump to the right level and beginners start at HSK 1. Every HSK-tagged record MUST store `syllabus_version = '3.0'`. |
| §17 #3 | **Official HSK 3.0 syllabus + CVDICT glosses (revised 2026-12-31)** | 2026-12-31 | Owner rejected self-authored teaching content. Primary content: official `HSK 3.0 考试大纲` (CLEC, 2025-11) from chinesetest.cn; Vietnamese meanings joined from CVDICT (CC BY-SA 4.0) with attribution in `ATTRIBUTION.md`. Unmatched entries stay NULL; no invented examples/translations. |
| §17 #4 | **100% free; external free Auth provider** | 2026-12-30 | Owner confirmed keeping **Firebase Authentication (Spark)** after comparing alternatives (Supabase Free rejected: 7-day pause + 2 auth emails/hour to team addresses only; Clerk/Auth0/Logto require a custom domain for production email). 50,000 MAU email/password free, no inactivity pause, strong password hashing performed by Google outside the 10 ms Worker CPU budget. Public Firebase Web identifiers are served by `GET /api/config` from Worker secrets / `.dev.vars`, so the client bundle and Git repo contain **no keys**. §6.2 CPU measurement executed; see §8 risk #3. |
| §17 #5 | **Keep $0; email reset enabled when a domain/provider is available** | 2026-12-30 | `EmailSender` abstraction returns `enabled: false`; `/api/config` reports `emailResetEnabled: false`; Forgot-password page shows a clear unavailable state and no fake form submission. In-session password change works via Firebase `reauthenticateWithCredential` + `updatePassword` + server audit event. |
| §17 #6 | **Email verification NOT required at registration** | 2026-12-30 | Registration creates a session immediately after Firebase confirms the account and the Worker provisions the D1 user. |
| §17 #7 | `[OPEN]` — AI provider and budget (Groq free evaluated 2026-12-30, **not activated**) | Needed by Phase 7 | Owner asked to evaluate free Groq models. Official docs (`console.groq.com/docs/rate-limits`, `/models`, checked 2026-12-30) show Free plan = **10 RPM, 100 RPD** org-wide for `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b` (8K TPM / 200K TPD; 131,072 context; Qwen strongest for Chinese, gpt-oss-20b fastest ~1000 tps). 100 RPD is too small for public multi-user traffic; suitable only as an optional assistant with clear quota-exhausted fallback. No Groq key obtained, no API called, no credits consumed; `deterministicAssistant.available = false` remains. Owner approval needed before activation in Phase 7. |
| §17 #8 | `[OPEN]` — Account deletion and retention | Before public launch | Proposal: self-service deletion. |
| Infra | Cloudflare Workers Free + D1 Free, `*.workers.dev` first; Firebase project `study-with-el` (Spark) | 2026-12-30 | `compatibility_date = 2026-12-28` (highest supported by installed Wrangler 4.177.0/workerd; `2026-12-30` failed local dev). Firebase Authorized domains: `localhost`, `study-with-elysia.elysiaa27.workers.dev`. |
| Repo / deploy | **Public GitHub repo + public Workers URL** | 2026-12-30 | Owner chose (a) stay 100% free accepting residual §6.2 cold-start CPU spikes; requested further optimization (done: 1,037 KB → 73 KB bundle) and UI polish using `ui-ux-pro-max` while preserving §4 brand. Repo: `https://github.com/Capieee/study-with-elysia` (PUBLIC); web: `https://study-with-elysia.elysiaa27.workers.dev`. |
| UI direction | Duolingo-inspired learning UX, **§4 brand wins** | 2026-12-30 | `ui-ux-pro-max` recommendations for accessibility, touch targets, inline validation, SVG icons and responsive layout applied; its Claymorphism/indigo palette was rejected as conflicting with `AGENTS.md` §4 (warm white, muted pink, calm minimalist). |

## 5. Verified external constraints (re-checked 2026-12-30)

- Workers Free: 10 ms CPU per HTTP request; waiting on network/DB does not count toward CPU (`https://developers.cloudflare.com/workers/platform/limits/`). Cloudflare allows occasional brief overages via isolate flexibility, but this is not a guaranteed budget.
- `workerd` caps Web Crypto PBKDF2 at 100,000 iterations (OWASP recommends 600,000); pure-JS scrypt/Argon2 exceeds the Free CPU budget. Password hashing is therefore delegated to Firebase Auth.
- Firebase ID token verification on Workers: Google publishes signing keys as X.509 certs; converted JWKs are cached in D1 (`auth_key_cache`, `migrations/0002_auth_key_cache.sql`) across isolates; `iss`, `aud`, `alg=RS256`, `exp`, `sub` always enforced.
- Workers static assets: `not_found_handling = "single-page-application"` plus `run_worker_first = ["/api/*"]`.
- D1 Free since 2026-09-01: account-wide daily row read/write limits are hard failures past the cap.
- YouTube captions API `captions.download` requires edit permission on the video (§6.3); baseline is user-provided subtitles.
- Resend free requires a verified domain for production sending.

## 6. Pending work

- Resolve §6.2 CPU risk (owner decision: accept Workers Free with measured overages, or approve Workers Paid $5/month).
- Public repo flip once §6.2 is resolved.
- Phase 2: HSK content model and licensed data (blocked on §17 #2, #3).
- Phases 3–7 in order per `AGENTS.md` §9; Phase 8 only if separately approved; Phase 9 production readiness.

## 7. Test results

| Level | Status | Evidence |
|---|---|---|
| Unit | **Passed** | `npm run test` → 7 files, **33/33 tests passed** (firebaseVerifier 10, rateLimit 2, validation 3, Web Crypto cost reference 1, contentSearch 6, SRS scheduler 3, API integration 8) |
| Integration | **Passed** | `tests/integration/api.test.ts` (8 tests incl. admin role enforcement) + local & remote D1 migrations 0001–0005 + live production API smoke |
| E2E | **Passed** | Phase 1: register → Dashboard → persist goal → change password → logout → login. Phase 2 slice 1: Dictionary 1,882 entries, `ni3 hao3` → 你好, favorite toggle, 9 HSK 3.0 levels. Slice 2: Grammar list/detail (examples, mistakes, comparison), Placement 6 questions → server score 5/6 → HSK 5 persisted after reload. Zero current console errors. |
| Responsive | **Passed** | Isolated iframes at 375 / 768 / 1440 px for Login, Dashboard, Dictionary, Grammar, Placement and Courses: `scrollWidth < innerWidth`, no horizontal overflow, zero console errors. |
| Security | **Passed** (automated subset) | 401/403/404/429, role escalation stripped by shared validator, `requireRole('admin')` denies students on content writes, ownership-scoped favorites/history, security headers on live Worker, no credentials in client bundle |

Additional executed checks:
- `npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:worker` → **Passed**.
- `npm run db:migrate:local` and `wrangler d1 migrations apply study-with-elysia --remote` → **Passed** (`0001_init.sql`, `0002_auth_key_cache.sql`).
- `npx wrangler deploy` → **Passed** (final version `5819efd3-cbf3-43e9-ad93-38cc0cc8aa0e`; Worker bundle ~87 KiB / 22 KiB gzip).
- `wrangler d1 migrations apply study-with-elysia --remote` → **Passed** for `0003`–`0012`, including official HSK 3.0 content (10,937 vocab + 921 grammar) and SRS tables.
- Public repository created and pushed: `https://github.com/Capieee/study-with-elysia` (`visibility: PUBLIC`, branch `main`).
- Live production smoke: `/api/health` 200, `/api/config` 200 with real Firebase config, `/api/me` 401 `UNAUTHENTICATED`, `/login` 200, `/register` 200, Firebase `accounts:signInWithPassword` reached successfully from deployed domain (no `unauthorized-domain`).

**§6.2 CPU measurements on real Workers Free (`wrangler tail --format json`):**
| Scenario | CPU ms | Under 10 ms? |
|---|---|---|
| `GET /api/health` | 4 | Yes |
| `GET /api/config` warm | 0 | Yes |
| `POST /api/auth/session` first E2E (X.509 conversion via `jose`) | 12 | **No** |
| `POST /api/auth/session` subsequent E2E | 2–5 | Yes |
| `PATCH /api/me/profile`, `POST /api/me/password-change` | 4–6 | Yes |
| `POST /api/auth/session` with D1 key cache (`jose`) | 1–18 (8 probes: 15,17,8,11,18,9,1,18) | **Intermittently no** |
| `POST /api/auth/session` with Web Crypto + D1 key cache | 1–23 (8 probes: 23,11,9,15,15,9,11,1) | **Intermittently no** |
| `POST /api/auth/session` after slim Worker (73 KB, no runtime Zod/Drizzle, CryptoKey cache) — 12 probes | 5,9,5,7,5,18,6,7,7,6,6,0 | 11/12 yes, 1 spike 18 ms |
| `POST /api/auth/session` final 10 probes | 6,10,13,16,11,5,5,4,0,5 | 7/10 yes, 3 spikes 10–16 ms |
| `POST /api/auth/session` real E2E login (valid Firebase token, cold isolate) | 14 ms | **No** (single cold spike; login succeeded) |

## 8. Known issues and risks

1. **§6.2 residual CPU risk (owner chose (a) accept, 2026-12-30):** after bundle optimization (1,037 KB → 73 KB, Web Crypto + D1 key cache + CryptoKey cache), typical CPU is 4–6 ms but cold-isolate spikes of 10–16 ms still occur, above the 10 ms Workers Free limit. Cloudflare did not reject requests during testing (isolate flexibility), but this is **not guaranteed at scale**. Hashing strength was never reduced; no billing change was made. If spikes cause user-visible failures later, the approved escalation path is Workers Paid ($5/month) or a redesigned session model (§14 approval needed).
2. **Password reset by email is not enabled** until an approved email path exists (§17 #5); partial Phase 1 exit criterion.
3. **100% free scaling limits:** public traffic beyond 100k Worker requests/day or D1 daily row caps will fail. In-memory rate limiting is per-isolate; Cloudflare WAF rules are needed before scale.
4. **Elysia AI unavailable by design** (§17 #7): deterministic fallback only; no paid credits consumed.
5. **Compatibility date:** `2026-12-28` due to installed Wrangler 4.177.0; re-check on deploy.
6. **Test accounts:** two clearly labelled accounts exist in Firebase Auth / D1 (`e2e-check@study-with-elysia.test`, `e2e-check-2@study-with-elysia.test`); delete manually in Firebase Console if unwanted.
7. **Copyright:** official HSK syllabus PDF is published by CLEC for exam preparation; cite source, do not claim CLEC endorsement.

## 9. Next action

Phase 6 expansion: extract remaining official HSK 1–6 sample questions and audio (via HTTP Range, no full 395 MB download) before Phase 5/7; Elysia AI remains off pending provider approval.
