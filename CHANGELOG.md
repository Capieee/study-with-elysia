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
- Deployed to Cloudflare Workers Free at `https://study-with-elysia.elysiaa27.workers.dev` with remote D1 migration and four Firebase public identifiers stored as Worker secrets. Measured real Workers Free CPU via `wrangler tail`: 7–8 ms on cold token-verification path (Google X.509 cert conversion), 0 ms warm, 4 ms health — all below the 10 ms Free limit. Added SVG favicon.
