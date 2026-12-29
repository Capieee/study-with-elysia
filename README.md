# Study with Elysia

Online Mandarin (Simplified Chinese) learning platform for Vietnamese learners. Responsive web app deployed on Cloudflare Workers. "Elysia" is the in-product AI learning assistant, not the coding agent.

## Specification

`AGENTS.md` is the governing specification. `PROJECT_STATUS.md` tracks current state, decisions and test evidence.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, Firebase Auth Web SDK (client)
- Backend: Cloudflare Workers, Hono 5, `jose` (Firebase ID token verification), Drizzle ORM + Cloudflare D1
- Testing: Vitest, ESLint, strict TypeScript
- Cost target: 100% free tiers (Workers Free, D1 Free, Firebase Auth Spark)

## Prerequisites

- Node.js 20+ (developed on v26.15.0), npm 11+
- Cloudflare account with Workers + D1
- Firebase project on Spark plan with Email/Password sign-in enabled
- Wrangler CLI (`npx wrangler`)

## Setup

```bash
npm install
cp .env.example .env.local   # fill VITE_FIREBASE_* from Firebase console
cp .dev.vars.example .dev.vars  # set FIREBASE_PROJECT_ID for local Worker dev
```

Copy `wrangler.jsonc.example` to `wrangler.jsonc` and set your D1 `database_id` after creating the database. Apply migrations:

```bash
npx wrangler d1 migrations apply study-with-elysia --local
```

## Local development

```bash
npm run dev          # Vite (5173) + Wrangler dev (8787)
npm run typecheck
npm run lint
npm run test
npm run build
```

## Environment variables

| Name | Location | Secret? | Purpose |
|---|---|---|---|
| `VITE_FIREBASE_API_KEY` | client `.env.local` | No (public web config) | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | client `.env.local` | No | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | client `.env.local` | No | Firebase project ID |
| `VITE_FIREBASE_APP_ID` | client `.env.local` | No | Firebase app ID |
| `FIREBASE_PROJECT_ID` | Worker `vars` / `.dev.vars` | No | Pinned token issuer & audience |

No API keys or secrets are placed in frontend variables other than Firebase's public web config.

## Deployment

See `DEPLOYMENT.md`. Deployment and making the repository public are approved in principle but occur only after Phase 1 verification on Workers Free.

## Documentation

`AGENTS.md`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`.
