# CHANGELOG — Study with Elysia

## 2026-12-30

- Phase 0: audited empty repository (`AGENTS.md`, `PROMPT_TO_AGENT.md` only), initialized local Git repository with `.gitignore`, recorded owner decisions for §17 #1, #4, #5, #6 and infra/repo constraints in `PROJECT_STATUS.md`.
- Added initial engineering documentation: `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `README.md`.
- Selected Firebase Authentication (Spark) for zero-cost strong password hashing outside the 10 ms Workers Free CPU budget; designed email-provider abstraction with password reset disabled until a verified domain is available; Elysia AI defaults to a deterministic unavailable state with no paid API usage.
