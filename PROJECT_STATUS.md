# PROJECT_STATUS — Study with Elysia

**Last updated:** 2026-12-30
**Current phase:** Phase 0 — **completed**; Phase 1 — **completed, UI-polished with `ui-ux-pro-max`, deployed and E2E-verified on Cloudflare Workers Free (`https://study-with-elysia.elysiaa27.workers.dev`); repository public at `https://github.com/Capieee/study-with-elysia`**.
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
| 1 | React/Vite/Tailwind SPA, Hono Worker, D1 migrations, Firebase ID token verification, server-side user provisioning, protected routes, profile persistence, password change, security headers, rate limiting, 21 unit/integration tests, deploy to Workers Free, E2E with real Firebase accounts, §6.2 CPU measurement | `src/`, `migrations/0001_init.sql`, `migrations/0002_auth_key_cache.sql`, `wrangler.jsonc`, `tests/`; command outputs in §7 |

## 3. Current work

Phase 1 completed including UI polish and public repository. Next: Phase 2 — HSK 3.0 content model, HSK 1 self-authored curriculum, CVDICT-based Chinese–Vietnamese dictionary (subject to license verification at source), and search/pagination.

## 4. Technical decisions (§17 answers and architecture)

| # | Decision | Recorded | Notes |
|---|---|---|---|
| §17 #1 | **MVP = Phases 1–7** | 2026-12-30 | Owner chose full scope. Phase 5 uses user-provided subtitles only (§6.3); Phase 7 runs a deterministic fallback with no paid API (§3.12). |
| §17 #2 | **HSK 3.0 + placement** | 2026-12-30 | Owner chose the option optimal for both experienced Chinese learners and complete beginners: HSK 3.0 (2025, 9 levels) with a placement assessment so advanced learners jump to the right level and beginners start at HSK 1. Every HSK-tagged record MUST store `syllabus_version = '3.0'`. |
| §17 #3 | **CVDICT + self-authored HSK 1** | 2026-12-30 | Owner chose the most stable licensed option: CVDICT (Chinese–Vietnamese, reported CC BY-SA 4.0) for dictionary data after verifying license at source and adding attribution; lessons, grammar, exercises and HSK 1 curriculum self-authored with internal quality review. |
| §17 #4 | **100% free; external free Auth provider** | 2026-12-30 | Owner confirmed keeping **Firebase Authentication (Spark)** after comparing alternatives (Supabase Free rejected: 7-day pause + 2 auth emails/hour to team addresses only; Clerk/Auth0/Logto require a custom domain for production email). 50,000 MAU email/password free, no inactivity pause, strong password hashing performed by Google outside the 10 ms Worker CPU budget. Public Firebase Web identifiers are served by `GET /api/config` from Worker secrets / `.dev.vars`, so the client bundle and Git repo contain **no keys**. §6.2 CPU measurement executed; see §8 risk #3. |
| §17 #5 | **Keep $0; email reset enabled when a domain/provider is available** | 2026-12-30 | `EmailSender` abstraction returns `enabled: false`; `/api/config` reports `emailResetEnabled: false`; Forgot-password page shows a clear unavailable state and no fake form submission. In-session password change works via Firebase `reauthenticateWithCredential` + `updatePassword` + server audit event. |
| §17 #6 | **Email verification NOT required at registration** | 2026-12-30 | Registration creates a session immediately after Firebase confirms the account and the Worker provisions the D1 user. |
| §17 #7 | `[OPEN]` — AI provider and budget | Needed by Phase 7 | Owner requires 100% free and no paid API. `deterministicAssistant.available = false`; UI states Elysia is unavailable; no simulated replies. |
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
| Unit | **Passed** | `npm run test` → 5 files, **22/22 tests passed** (firebaseVerifier 9, rateLimit 2, validation 3, Web Crypto cost reference 1, API integration 7) |
| Integration | **Passed** | `tests/integration/api.test.ts` (7 tests) + local & remote Wrangler smoke |
| E2E | **Passed** | Real browser on `https://study-with-elysia.elysiaa27.workers.dev`: register `e2e-check-2@study-with-elysia.test` → Dashboard → set daily goal 30 → reload persisted → change password → logout → login with new password → Dashboard; earlier `e2e-check@study-with-elysia.test` exercised goal/password/logout/login. Zero console errors. |
| Responsive | **Passed** | Verified via isolated iframes at 375 / 768 / 1440 px for both Login and Dashboard: `scrollWidth == innerWidth` (no horizontal overflow), button height 48.1 px, input height 46.1 px (≥44 px touch target), zero console errors. Login and Dashboard screenshots reviewed visually. |
| Security | **Passed** (automated subset) | 401/403/404/429, role escalation stripped by Zod, security headers on live Worker, no credentials in client bundle, remote D1 rows verified (`role=student`, `status=active`) |

Additional executed checks:
- `npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:worker` → **Passed**.
- `npm run db:migrate:local` and `wrangler d1 migrations apply study-with-elysia --remote` → **Passed** (`0001_init.sql`, `0002_auth_key_cache.sql`).
- `npx wrangler deploy` → **Passed** (final version `85c21f38-3309-4bc4-bf41-63de1ad1ff70`; Worker bundle 73.62 KiB / 19.17 KiB gzip).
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

## 9. Next action

Start Phase 2: add `syllabus_version` content model, HSK 3.0 level/unit/lesson structure, HSK 1 self-authored curriculum, CVDICT-based dictionary import after verifying CC BY-SA 4.0 at source, indexed/paginated search, and admin-only content writes.
