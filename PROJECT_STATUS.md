# PROJECT_STATUS — Study with Elysia

**Last updated:** 2026-12-30
**Current phase:** Phase 0 (Audit and foundation) — completed; Phase 1 (Infrastructure and auth) — in progress.
**Official name:** Study with Elysia. UI language: Vietnamese. Learning language: Simplified Chinese (extensible to Traditional).

## 1. Audit result (Phase 0)

- Starting state: new project. Repository root contained only `AGENTS.md` and `PROMPT_TO_AGENT.md`; no source code, no Git repository, no Cloudflare/Wrangler config, no database migrations, no dependencies, no `.env*`.
- Toolchain available on the development machine: Node `v26.15.0`, npm `11.3.0`, Wrangler `4.177.0`.
- Cloudflare account: exists; custom domain: not yet owned.
- Git repository: initialized locally, private, no remote configured.

## 2. Completed milestones

| Phase | Milestone | Evidence |
|---|---|---|
| 0 | Repository audit, decision log, architecture/data/API/security/testing/deployment documentation, Git initialization | `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `README.md`, `.gitignore`, local `.git` |

## 3. Current work

Phase 1 vertical slice: Cloudflare Workers + Hono API, D1 schema/migrations, Firebase Authentication (Spark) integration with server-side ID token verification, login/register/forgot-password UI in Vietnamese, protected routes, security headers, rate limiting, and tests.

## 4. Technical decisions (§17 answers and architecture)

| # | Decision | Recorded | Notes |
|---|---|---|---|
| §17 #1 | **MVP = Phases 1–7** | 2026-12-30 | Owner chose full scope. Phase 5 uses user-provided subtitles only (§6.3); Phase 7 runs a deterministic fallback with no paid API (§3.12). |
| §17 #2 | `[OPEN]` — HSK syllabus version (2.0 vs 3.0) | Needed by Phase 2 | Proposal: 3.0 (2025 syllabus) with explicit `syllabus_version` field on every HSK-tagged record. |
| §17 #3 | `[OPEN]` — Content source, license, quality reviewer | Needed by Phase 2 | Evaluate CC-CEDICT/CVDICT (§6.4); verify license at source; start with HSK 1 only. |
| §17 #4 | **100% free; external free Auth provider** | 2026-12-30 | Owner requires $0 cost. Chosen: **Firebase Authentication (Spark)** — 50,000 MAU email/password free, no inactivity pause, strong password hashing performed by Google outside the 10 ms Worker CPU budget. Supabase Free rejected: pauses after 7 days of inactivity and limits auth emails to 2/hour. §6.2 CPU measurement still required on a real Workers deployment for token verification + D1 writes; no weakening of hashing. |
| §17 #5 | **Keep $0; email reset enabled when a domain/provider is available** | 2026-12-30 | Design an email-provider abstraction (Resend free: 3,000 emails/month, 100/day, requires a verified sending domain). Until a verified domain exists, password reset shows a clear "unavailable" state; in-session password change still works. Firebase's built-in reset email will be evaluated during Phase 1 configuration as a possible zero-domain path. |
| §17 #6 | **Email verification NOT required at registration** | 2026-12-30 | Only needed where explicitly required (e.g. password reset). |
| §17 #7 | `[OPEN]` — AI provider and budget | Needed by Phase 7 | Owner requires 100% free and no paid API. Default: deterministic, clearly labelled fallback; no simulated AI replies. |
| §17 #8 | `[OPEN]` — Account deletion and retention | Before public launch | Proposal: self-service deletion. |
| Infra | Cloudflare Workers Free + D1 Free, `*.workers.dev` first | 2026-12-30 | 100,000 Worker requests/day, 10 ms CPU/request, D1 5M rows read/day, 100k rows written/day, 500 MB/DB. |
| Repo / deploy | Public repository and public deployment approved **in principle**, executed **after Phase 1 verification** | 2026-12-30 | No secrets in repo; deploy only after auth flows and access-denial checks pass locally and on real Workers. |

## 5. Verified external constraints (re-checked 2026-12-30)

- Workers Free: 10 ms CPU per HTTP request; waiting on network/DB does not count toward CPU. Source: `https://developers.cloudflare.com/workers/platform/limits/`.
- `workerd` caps Web Crypto PBKDF2 at 100,000 iterations (OWASP recommends 600,000 for PBKDF2-SHA256); scrypt/Argon2 in pure JS exceeds the Free CPU budget. This is why password hashing is delegated to Firebase Auth rather than lowered to fit.
- Firebase ID token verification on Workers: verify RS256 signature with `jose` `importX509` against `https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com`, cache keys using `Cache-Control: max-age`, enforce `iss = https://securetoken.google.com/<projectId>`, `aud = <projectId>`, `alg = RS256`, `exp`, `sub`, and `auth_time`.
- Workers static assets: `not_found_handling = "single-page-application"` plus `run_worker_first = ["/api/*"]` so the SPA fallback never intercepts API routes.
- D1 Free since 2026-09-01: account-wide daily row read/write limits are hard failures past the cap.
- YouTube captions API `captions.download` requires edit permission on the video (§6.3); baseline is user-provided subtitles.
- Resend free requires a verified domain for production sending.

## 6. Pending work

- Phase 1: finish auth vertical slice, run tests/build, measure real Workers CPU before public deploy, configure Firebase project with owner's credentials.
- Phase 2: HSK content model and licensed data (blocked on §17 #2, #3).
- Phases 3–7 in order per `AGENTS.md` §9.
- Phase 8 only if separately approved.
- Phase 9 production readiness (security/performance audits, E2E, backup verification, public URL).

## 7. Test results

| Level | Status | Evidence |
|---|---|---|
| Unit | Not implemented / Not tested | No test execution yet |
| Integration | Not implemented / Not tested | No test execution yet |
| E2E | Not implemented / Not tested | No test execution yet |
| Responsive | Not implemented / Not tested | No test execution yet |
| Security | Not implemented / Not tested | No test execution yet |

Update this table only after an actual execution with command output.

## 8. Known issues and risks

1. **Firebase project credentials not yet supplied.** Until `VITE_FIREBASE_*` (client) and `FIREBASE_PROJECT_ID` (Worker vars) are configured, sign-in shows a clear configuration-required state; no fake login is performed.
2. **Password reset by email is not enabled** until a verified sending domain / approved provider is available (§17 #5). Partial Phase 1 exit criterion.
3. **100% free scaling limits:** public traffic beyond 100k Worker requests/day or D1 daily row caps will fail until an upgrade is explicitly approved. Rate limiting and indexed queries are mandatory to conserve quota.
4. **§6.2 CPU measurement pending** on a real deployed Workers Free instance (local `wrangler dev` does not enforce the same limit).
5. **AI unavailable by design** (§17 #7): deterministic fallback only; no paid credits consumed.

## 9. Next action

Complete the Phase 1 vertical slice, run type check, lint, unit tests and production build, then request approval to deploy on Workers Free for real CPU measurement.
