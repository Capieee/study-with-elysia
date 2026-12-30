# DEPLOYMENT — Study with Elysia

## Target (approved 2026-12-30, execute after Phase 1 verification)

- Cloudflare **Workers Free** + **D1 Free** + **Workers Static Assets**.
- Public URL on `*.workers.dev` first; custom domain later when owned (also required for a custom-domain transactional email sender).
- Repository is approved to become **public**, but only after secrets scanning and verification that no `.dev.vars`, keys or service-account files are committed.

## Prerequisites

1. Cloudflare account with Workers Free and D1 access.
2. Firebase project on the **Spark (no-cost)** plan with Email/Password sign-in enabled and authorized domains including the deployment host (`localhost` for dev, `<worker>.workers.dev` for production).
3. Wrangler authenticated locally (`npx wrangler login`) or a `CLOUDFLARE_API_TOKEN` in CI with minimal required scopes.

## Configuration

`wrangler.jsonc` defines:
- `name = "study-with-elysia"`, `compatibility_date = "2026-12-28"` (highest date supported by the installed Wrangler/workerd; re-check on deploy)
- `main = "./src/server/index.ts"` (slim Worker: ~73 KiB / 19 KiB gzip, no runtime Zod or Drizzle)
- `assets = { directory: "./dist-client", binding: "ASSETS", not_found_handling: "single-page-application", run_worker_first: ["/api/*"] }`
- `d1_databases = [{ binding: "DB", database_name: "study-with-elysia", database_id = "<replace-after-creation>" }]`
- No Firebase values in `vars`: Cloudflare forbids a var and a secret sharing the same name, so all four configuration names are provided as Worker **secrets** on deploy (`npx wrangler secret put <NAME>`) and via `.dev.vars` locally. Google's public certs are fetched over HTTPS; no other secrets are required in Phase 1. Email provider API keys are added only when §17 #5 is resolved.

Client build variables: **none**. Firebase's public Web config is returned by `GET /api/config`, so no keys or identifiers are embedded in the frontend bundle at build time.

## Procedures

1. `npm ci && npm run typecheck && npm run lint && npm run test && npm run build`
2. `npx wrangler d1 create study-with-elysia` → copy `database_id` into `wrangler.jsonc` (a database ID is an account-specific identifier, not a secret; the current deployed ID is committed).
3. `npx wrangler d1 migrations apply study-with-elysia --local` for local verification; `--remote` for the real D1 database.
4. `npx wrangler deploy --dry-run` then `npx wrangler deploy`.
5. Add the resulting `https://<worker>.<subdomain>.workers.dev` URL to Firebase Console → Authentication → Settings → Authorized domains.
6. Verify `/api/health`, `/api/config`, unauthenticated `/api/me` → `401`, real sign-in, and measure CPU time via `npx wrangler tail` during sign-in/token exchange (§6.2). Record measured CPU in `PROJECT_STATUS.md`.
7. Backup/restore: D1 Time Travel (7 days on Free) via `npx wrangler d1 time-travel restore` — verify before public launch (Phase 9).

## Free-tier limits to monitor

Workers Free: 100,000 requests/day, 10 ms CPU/request, 50 subrequests/request. D1 Free: 5,000,000 rows read/day, 100,000 rows written/day, 500 MB per database, 5 GB account total; hard failures past daily caps since 2026-09-01. Any upgrade requires explicit owner approval (§14).
