# Study with Elysia

Online Mandarin (Simplified Chinese) learning platform for Vietnamese learners. Responsive web app deployed on Cloudflare Workers. "Elysia" is the in-product AI learning assistant, not the coding agent.

## Specification

`AGENTS.md` is the governing specification. `PROJECT_STATUS.md` tracks current state, decisions and test evidence.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, Firebase Auth Web SDK (client)
- Backend: Cloudflare Workers, Hono 5, native Web Crypto Firebase ID token verification, prepared SQL on Cloudflare D1 (~73 KiB Worker bundle)
- Testing: Vitest, ESLint, strict TypeScript
- Cost target: 100% free tiers (Workers Free, D1 Free, Firebase Auth Spark)

## Prerequisites

- Node.js 20+ (developed on v26.15.0), npm 11+
- Cloudflare account with Workers + D1
- Firebase project on the Spark plan with Email/Password sign-in enabled
- Wrangler CLI (`npx wrangler`)

## Setup

```bash
npm install
cp .dev.vars.example .dev.vars  # fill Firebase project ID and public web config
```

Copy `wrangler.jsonc` values into your own Wrangler configuration and replace the D1 `database_id` after creating the database (see `DEPLOYMENT.md`). Apply local migrations:

```bash
npm run db:migrate:local
```

## Local development

```bash
npm run dev          # Vite (5173) + Wrangler dev (8787)
npm run typecheck
npm run lint
npm run test
npm run build
npm run check:worker
```

## Environment variables

All configuration is server-side. The Worker serves Firebase's public Web identifiers through `GET /api/config`; the client bundle contains **no API keys or secrets**.

| Name | Local | Deploy | Purpose |
|---|---|---|---|
| `FIREBASE_PROJECT_ID` | `.dev.vars` | `wrangler secret put` | Pinned token issuer & audience |
| `FIREBASE_WEB_API_KEY` | `.dev.vars` | `wrangler secret put` | Firebase Web config via `/api/config` (public identifier, not a secret) |
| `FIREBASE_AUTH_DOMAIN` | `.dev.vars` | `wrangler secret put` | Firebase Auth domain |
| `FIREBASE_APP_ID` | `.dev.vars` | `wrangler secret put` | Firebase app ID |
| `VITE_FIREBASE_*` | — | — | Not used; removed intentionally |

If Firebase variables are empty, the UI displays a clear configuration-required state and never shows a logged-in state.

## Deployment

See `DEPLOYMENT.md`. Deployment and making the repository public are approved in principle but occur only after Phase 1 verification on Workers Free.

## Data attribution

Starter dictionary data includes a curated subset of CVDICT by Phong Phan (CC BY-SA 4.0). See `ATTRIBUTION.md` for license, share-alike obligations and quality notes. Self-authored content is not labelled official HSK material.

## Documentation

`AGENTS.md`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`.
