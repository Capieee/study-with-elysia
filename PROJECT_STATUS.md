# PROJECT_STATUS — Study with Elysia

**Last updated:** 2026-12-30
**Current phase:** Phase 0 (Audit and foundation) — **completed**; Phase 1 (Infrastructure and auth) — **vertical slice implemented and locally verified; real Workers CPU measurement and Firebase configuration still pending**.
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
| 1 | React/Vite/Tailwind SPA, Hono Worker, D1 migration, Firebase ID token verification, server-side user provisioning, protected routes, profile persistence, password change, security headers, rate limiting, unit + integration tests | `src/`, `migrations/0001_init.sql`, `wrangler.jsonc`, `tests/`; command outputs in §7 |

## 3. Current work

Phase 1 verification follow-ups: obtain Firebase Spark project credentials from the owner, deploy to a real Workers Free instance, measure sign-in/token-verification CPU time via `wrangler tail` (§6.2), then obtain final approval to publish the repository and expose the public URL.

## 4. Technical decisions (§17 answers and architecture)

| # | Decision | Recorded | Notes |
|---|---|---|---|
| §17 #1 | **MVP = Phases 1–7** | 2026-12-30 | Owner chose full scope. Phase 5 uses user-provided subtitles only (§6.3); Phase 7 runs a deterministic fallback with no paid API (§3.12). |
| §17 #2 | `[OPEN]` — HSK syllabus version (2.0 vs 3.0) | Needed by Phase 2 | Proposal: 3.0 (2025 syllabus) with explicit `syllabus_version` field on every HSK-tagged record. |
| §17 #3 | `[OPEN]` — Content source, license, quality reviewer | Needed by Phase 2 | Evaluate CC-CEDICT/CVDICT (§6.4); verify license at source; start with HSK 1 only. |
| §17 #4 | **100% free; external free Auth provider** | 2026-12-30 | Owner confirmed keeping **Firebase Authentication (Spark)** after comparing alternatives (Supabase Free rejected: 7-day pause + 2 auth emails/hour to team addresses only; Clerk/Auth0/Logto require a custom domain for production email). 50,000 MAU email/password free, no inactivity pause, strong password hashing performed by Google outside the 10 ms Worker CPU budget. Worker verifies ID tokens with `jose` + Google X.509 certs, pinned issuer/audience. Public Firebase Web identifiers are served by `GET /api/config` from Worker secrets / `.dev.vars`, so the client bundle and Git repo contain **no keys**. §6.2 CPU measurement still pending on real Workers; no weakening of hashing. |
| §17 #5 | **Keep $0; email reset enabled when a domain/provider is available** | 2026-12-30 | `EmailSender` abstraction returns `enabled: false`; `/api/config` reports `emailResetEnabled: false`; Forgot-password page shows a clear unavailable state and no fake form submission. In-session password change works via Firebase `reauthenticateWithCredential` + `updatePassword` + server audit event. |
| §17 #6 | **Email verification NOT required at registration** | 2026-12-30 | Registration creates a session immediately after Firebase confirms the account and the Worker provisions the D1 user. |
| §17 #7 | `[OPEN]` — AI provider and budget | Needed by Phase 7 | Owner requires 100% free and no paid API. `deterministicAssistant.available = false`; UI states Elysia is unavailable; no simulated replies. |
| §17 #8 | `[OPEN]` — Account deletion and retention | Before public launch | Proposal: self-service deletion. |
| Infra | Cloudflare Workers Free + D1 Free, `*.workers.dev` first | 2026-12-30 | `compatibility_date = 2026-12-28` (highest supported by installed Wrangler 4.177.0/workerd; `2026-12-30` failed local dev). |
| Repo / deploy | Public repository and public deployment approved **in principle**, executed **after Phase 1 verification** | 2026-12-30 | Local-only private Git so far; no secrets committed. |

## 5. Verified external constraints (re-checked 2026-12-30)

- Workers Free: 10 ms CPU per HTTP request; waiting on network/DB does not count toward CPU (`https://developers.cloudflare.com/workers/platform/limits/`).
- `workerd` caps Web Crypto PBKDF2 at 100,000 iterations (OWASP recommends 600,000); pure-JS scrypt/Argon2 exceeds the Free CPU budget. Password hashing is therefore delegated to Firebase Auth.
- Firebase ID token verification on Workers: `jose.importX509` + `exportJWK` + `createLocalJWKSet` against Google's X.509 cert endpoint, key cache honoring `Cache-Control: max-age`, enforce `iss = https://securetoken.google.com/<projectId>`, `aud = <projectId>`, `alg = RS256`, `exp`, `sub`.
- Workers static assets: `not_found_handling = "single-page-application"` plus `run_worker_first = ["/api/*"]`.
- D1 Free since 2026-09-01: account-wide daily row read/write limits are hard failures past the cap.
- YouTube captions API `captions.download` requires edit permission on the video (§6.3); baseline is user-provided subtitles.
- Resend free requires a verified domain for production sending.

## 6. Pending work

- Phase 1 completion: owner supplies Firebase Spark config, deploy on Workers Free, measure CPU via `wrangler tail`, verify remote D1 migration and auth flows, then publish repo + public URL.
- Phase 2: HSK content model and licensed data (blocked on §17 #2, #3).
- Phases 3–7 in order per `AGENTS.md` §9.
- Phase 8 only if separately approved.
- Phase 9 production readiness (security/performance audits, E2E, backup verification, public URL).

## 7. Test results

| Level | Status | Evidence |
|---|---|---|
| Unit | **Passed** | `npm run test` → 4 test files, 19 tests passed (firebaseVerifier 7, rateLimit 2, validation 3, API integration 7) |
| Integration | **Passed** | `tests/integration/api.test.ts` (7 tests) + local Wrangler smoke: `/api/health` 200, `/api/config` 200, `/api/me` 401 with `UNAUTHENTICATED` envelope, `/login` SPA 200, local D1 migration applied (3 tables) |
| E2E | **Not implemented** | No browser E2E suite; authentication requires real Firebase credentials |
| Responsive | **Not tested** at 375/768/1440 px | Browser tool has no viewport resize; login page checked at 738 px with no console errors and no horizontal overflow (`scrollWidth 723 <= innerWidth 738`), visual screenshot reviewed |
| Security | **Passed** (automated subset) | Unauthorized/invalid-token/unprovisioned access → 401; suspended user → 403; role escalation stripped by Zod; 404/429 envelopes; security headers verified on live local Worker |

Additional executed checks:
- `npm run typecheck` → passed (client + server strict TypeScript).
- `npm run lint` → passed (ESLint 10, 0 errors/warnings).
- `npm run build` → passed (`dist-client/index.html` 0.45 kB, CSS 14.13 kB / 3.89 kB gzip, JS 399.54 kB / 122.80 kB gzip).
- `npm run check:worker` → passed (`wrangler deploy --dry-run`, Total Upload 1051.92 KiB / 181.44 KiB gzip).
- `npm run db:migrate:local` → passed (7 SQL commands, `0001_init.sql` applied; verified `auth_events`, `d1_migrations`, `sqlite_sequence`, `user_profiles`, `users`).

## 8. Known issues and risks

1. **Firebase project credentials not yet supplied.** Until `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_APP_ID` are set in `.dev.vars`/`wrangler.jsonc`, `/api/config` returns `firebase: null` and the UI shows a clear configuration-required state. No fake login is performed.
2. **Password reset by email is not enabled** until an approved email path exists (§17 #5); partial Phase 1 exit criterion.
3. **§6.2 CPU measurement pending** on a real deployed Workers Free instance; local `wrangler dev` does not enforce the same CPU limit.
4. **100% free scaling limits:** public traffic beyond 100k Worker requests/day or D1 daily row caps will fail until an upgrade is explicitly approved. In-memory rate limiting is per-isolate; Cloudflare WAF rules are needed before scale.
5. **Elysia AI unavailable by design** (§17 #7): deterministic fallback only; no paid credits consumed.
6. **Compatibility date:** `2026-12-28` due to installed Wrangler 4.177.0; re-check on deploy.
7. **Repository visibility:** still private locally; public flip pending final verification.

## 9. Next action

Owner creates a Firebase Spark project with Email/Password enabled and provides the four public identifiers (plus Cloudflare D1 creation), so Phase 1 can be deployed on Workers Free, CPU measured, and end-to-end auth verified before publishing the repository.
