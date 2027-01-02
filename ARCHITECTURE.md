# ARCHITECTURE — Study with Elysia

## 1. Principles

1. Correctness and reliability > security and data integrity > performance > usability > educational effectiveness > visual quality > feature breadth (`AGENTS.md` §1).
2. Server-side authority: all authorization, scoring, scheduling and due-date computation happen on the Worker; the client never sets ownership, roles or due dates.
3. Typed contracts shared between client and server; dependency-free shared validators at every boundary (keeps Workers cold-start CPU low).
4. No fabricated data, no fake buttons, no simulated AI.
5. Cloudflare-compatible, zero-cost runtime within Workers Free + D1 Free limits.

## 2. System shape

```
Browser (React 19 + TypeScript + Vite + Tailwind CSS 4; no bundled keys)
   |  GET /api/config -> public Firebase Web identifiers
   |  HTTPS / Bearer Firebase ID token
   v
Cloudflare Workers (Hono 5, TypeScript, ~87 KiB bundle / 22 KiB gzip)
   |-- /api/*  -> Hono routes (auth middleware, shared lightweight validators, rate limit, error envelope)
   |              |-- Web Crypto: verify Firebase ID token (RS256, Google service_accounts JWK endpoint cached in D1 + CryptoKey in isolate)
   |              |-- D1 (prepared SQL): users, profiles, auth events, cached public keys
   |              `-- External adapters: email (abstract), AI (abstract, disabled by default)
   `-- static assets -> Workers Static Assets (SPA fallback, run_worker_first = ["/api/*"])
```

Authentication decision (§17 #4): passwords are created, stored and verified by **Firebase Authentication (Spark)**, outside the Worker. The Worker only verifies Google-signed ID tokens using Web Crypto (JWKs converted from Google X.509 certs, cached in D1 `auth_key_cache`), then maps `sub` to an application user row in D1. This keeps strong password hashing while avoiding CPU-heavy JS crypto on the hot path. **Measured §6.2 reality:** after shrinking the Worker bundle from 1,037 KB to 73 KB, median CPU is 4–6 ms with occasional cold-isolate spikes of 10–16 ms (limit 10 ms). Owner accepted this residual risk on Workers Free (§17 #4); see `PROJECT_STATUS.md` §7–8.

## 3. Repository layout

```
src/
  shared/        # Shared TypeScript contracts and Zod schemas (client + server)
  server/        # Hono app, routes, middleware, auth, db, adapters, config
    db/          # Drizzle schema, migrations, client factory
    middleware/  # auth, error envelope, security headers, rate limiting
    auth/        # Firebase ID token verifier, session/user provisioning
    adapters/    # email (disabled until configured), AI (deterministic fallback)
  client/        # React SPA: pages, components, lib, styles, api client
migrations/      # D1 SQL migrations (Wrangler)
tests/           # Vitest unit and integration tests
```

## 4. Request and error contract

Success: `{ "data": <payload> }`. Error: `{ "error": { "code": "STRING_CODE", "message": "Human-readable Vietnamese or neutral text", "details"?: [...] } }`. Internal errors never leak stack traces or secrets. See `API_DOCUMENTATION.md`.

## 5. Security baseline

- Authorization middleware resolves identity from a verified Firebase ID token and loads the user from D1; a valid token alone does not grant a role — roles are stored server-side.
- Ownership checks on every private resource (`user_id` from server context, never from request body/query).
- In-memory token-bucket rate limiting per IP for sensitive endpoints (login/register/token exchange, password change); Cloudflare-managed rules are documented for production.
- Security headers on every response (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`); HSTS when served over HTTPS by Cloudflare.
- Secrets exist only as Wrangler secrets / local `.dev.vars`; never in frontend env variables or bundles.

## 6. Design system (§4)

Brand tokens from `AGENTS.md` §4 with a WCAG AA contrast-safe accent (`--color-accent-strong: #A8556E`, 5.01:1 on white) for buttons and accent text; decorative muted pink `#C97B8F` retained for soft highlights. UI UX guidance from `ui-ux-pro-max` applied for accessibility, touch targets, form feedback and responsive layout without overriding the §4 brand. Tokens in `src/client/src/styles/tokens.css`:
- `--bg`: `#FBF8F6` (warm off-white), `--surface`: `#FFFFFF`, `--surface-muted`: `#F5F0EE`
- `--text`: `#2B2726` (dark charcoal), `--text-muted`: `#6F6663`
- `--accent`: `#C97B8F` (muted pink), `--accent-hover`: `#B5677C`, `--accent-soft`: `#F8E8EC`
- `--border`: `#E9E1DE`, `--success`: `#3E8E68`, `--warning`: `#B87B3B`, `--error`: `#B84C4C`
- Radii: 12–16 px; restrained borders/shadows; no heavy gradients or animation.
- Fonts: system stack with `"Noto Sans SC"`, `"PingFang SC"`, `"Microsoft YaHei"` fallbacks for Simplified Chinese and Vietnamese diacritics. `lang="vi"` on document; `lang="zh-Hans"` on Chinese content.

## 7. Data and performance

- D1 (SQLite) with Drizzle ORM; indexed search and paginated responses everywhere collections are returned. No full-table loads.
- UTC ISO-8601 timestamps stored as text; day/streak calculations in the user's time zone once analytics are implemented (§3.11 proposal).
- Static assets and Worker code-splitting via Vite; lazy-loaded routes; minimal dependencies.

### Runtime choice: Workers + Static Assets (not Pages)

Official Cloudflare docs (`pages/functions/`, checked 2027-01-03): "For new full-stack applications and APIs, use Cloudflare Workers with Workers Static Assets". Pages Functions execute on the same Workers runtime and share the same Free CPU budget (10 ms), so migrating to Pages would not reduce our §6.2 cold-start CPU spikes and would give up unified bindings/observability. **Decision: stay on Workers + Static Assets.**

### Groq free provider evaluation (2026-12-30, not activated)

Official Groq docs (`console.groq.com/docs/rate-limits`, `/models`) confirm Free tier = **10 RPM / 100 RPD** organization-wide, 8K TPM / 200K TPD for `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b` (131,072 context). `qwen/qwen3.8-27b` is the best fit for Mandarin explanation, `gpt-oss-20b` is fastest (~1000 tps). 100 RPD cannot support public multi-user traffic; if approved in Phase 7, Groq would be an optional provider behind the AI abstraction with server-side secret, rate limiting, explicit AI labelling and an honest quota-exhausted fallback. No key or API call has been activated.

## 8. Phased delivery

Phases 1–7 form the MVP (§17 #1). Each phase ships one verified vertical slice (UI → API → database → tests) before the next begins. Phase 8 is out of scope unless approved. Phase 9 covers audits, backup verification and public deployment verification.
