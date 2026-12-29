# PROJECT_STATUS — Study with Elysia

**Last updated:** 2026-12-30
**Current phase:** Phase 0 (Audit and foundation) — **completed**; Phase 1 (Infrastructure and auth) — **implemented, deployed on Cloudflare Workers Free (`https://study-with-elysia.elysiaa27.workers.dev`), CPU measured (§6.2); remaining: add the deployed domain to Firebase Authorized domains, real-user E2E login, and publish the repository**.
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
| 1 | React/Vite/Tailwind SPA, Hono Worker, D1 migration, Firebase ID token verification, server-side user provisioning, protected routes, profile persistence, password change, security headers, rate limiting, unit + integration tests, deploy to Workers Free, CPU measurement | `src/`, `migrations/0001_init.sql`, `wrangler.jsonc`, `tests/`; command outputs in §7 |

## 3. Current work

Phase 1 final verification: the owner must add `study-with-elysia.elysiaa27.workers.dev` to Firebase Console → Authentication → Settings → Authorized domains; then real-user registration/login E2E on the deployed URL and final CPU confirmation with a valid Firebase ID token, followed by publishing the repository.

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

Production deployment (2026-12-30):
- D1 `study-with-elysia` created (`f3bf540b-febf-4194-b279-7170d1ec3c2d`, APAC); `0001_init.sql` applied `--remote` (7 commands).
- Four Firebase public identifiers uploaded as Worker secrets (`wrangler secret put`); none in `wrangler.jsonc` or client bundle.
- `npx wrangler deploy` → `https://study-with-elysia.elysiaa27.workers.dev` (version `078c4244-3d51-4568-a3eb-12ccc05b27ad`).
- Live smoke: `/api/health` 200, `/api/config` 200 with real Firebase config, `/api/me` 401 `UNAUTHENTICATED`, `/login` 200 with zero console errors.
- **§6.2 CPU measurement on real Workers Free** (`wrangler tail --format json`, cold isolate): `POST /api/auth/session` with a valid-signature-format RS256 probe token (forces Google X.509 cert fetch + `importX509`/`exportJWK` conversion) → **7 ms, 8 ms, 8 ms CPU** (under the 10 ms Free limit); warm cached path → **0 ms CPU**; `GET /api/health` → **4 ms CPU**. Full verified-token + D1-write CPU still to be measured with a real user token.

Additional executed checks:
- `npm run typecheck` → passed (client + server strict TypeScript).
- `npm run lint` → passed (ESLint 10, 0 errors/warnings).
- `npm run build` → passed (`dist-client/index.html` 0.45 kB, CSS 14.13 kB / 3.89 kB gzip, JS 399.54 kB / 122.80 kB gzip).
- `npm run check:worker` → passed (`wrangler deploy --dry-run`, Total Upload 1051.92 KiB / 181.44 KiB gzip).
- `npm run db:migrate:local` → passed (7 SQL commands, `0001_init.sql` applied; verified `auth_events`, `d1_migrations`, `sqlite_sequence`, `user_profiles`, `users`).

## 8. Known issues and risks

1. **Firebase Authorized domains (action required):** `study-with-elysia.elysiaa27.workers.dev` has not yet been added to Firebase Console → Authentication → Settings → Authorized domains. Until added, login on the deployed URL will return `auth/unauthorized-domain`. Local `localhost` is authorized (verified: real Firebase Auth endpoint answered 400 `EMAIL_NOT_FOUND` for a non-existent probe account, no domain error).
2. **Password reset by email is not enabled** until an approved email path exists (§17 #5); partial Phase 1 exit criterion.
3. **§6.2 cold-path CPU measured at 7–8 ms** on real Workers Free (limit 10 ms); full verified-token + D1-write measurement with a real user token is still pending.
4. **100% free scaling limits:** public traffic beyond 100k Worker requests/day or D1 daily row caps will fail until an upgrade is explicitly approved. In-memory rate limiting is per-isolate; Cloudflare WAF rules are needed before scale.
5. **Elysia AI unavailable by design** (§17 #7): deterministic fallback only; no paid credits consumed.
6. **Compatibility date:** `2026-12-28` due to installed Wrangler 4.177.0; re-check on deploy.
7. **Repository visibility:** still private locally; public flip pending final verification.

## 9. Next action

Owner adds `study-with-elysia.elysiaa27.workers.dev` to Firebase Authorized domains (one click in the Firebase console) → run real-user register/login E2E on the deployed URL → confirm full CPU with a valid Firebase ID token → publish the repository and move to Phase 2 (blocked on §17 #2 and #3).
