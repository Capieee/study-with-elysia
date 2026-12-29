# TESTING — Study with Elysia

Framework: Vitest (unit/integration against a mocked/in-memory D1 binding and injectable token verifier). Type check: `tsc --noEmit`. Lint: ESLint. Build: `vite build` for the client plus `wrangler deploy --dry-run` for the Worker bundle.

## Commands (from repository root, once dependencies are installed)

- `npm run typecheck` — strict TypeScript check for client, server and shared code.
- `npm run lint` — ESLint across `src/` and `tests/`.
- `npm run test` — Vitest unit and integration suite.
- `npm run build` — Vite production build of the SPA.
- `npm run check:worker` — Wrangler dry-run validation of the Worker bundle and bindings.
- `npm run dev` — local Vite + Wrangler dev servers.

## Planned coverage by level (`AGENTS.md` §10)

| Level | Covers | Status |
|---|---|---|
| Unit | Zod schemas, error envelope, rate limiter, Firebase token claim validation, SRS scheduler (Phase 4), scoring rules (Phase 6) | Phase 1 in progress |
| Integration | Hono routes + auth middleware + D1 user provisioning/ownership checks | Phase 1 in progress |
| E2E | Register → log in → dashboard → lesson → vocabulary → flashcards → exercise → progress → log out | Not implemented |
| Responsive | Login, register, dashboard on desktop (1440px), tablet (768px), mobile (375px) | Not tested |
| Security | Unauthorized access rejected, cross-user data denied, role escalation denied, invalid input rejected, no credentials in responses | Phase 1 in progress |

## Reporting rule

Every item is reported as exactly one of **Not implemented / Not tested / Failed / Passed**. "Passed" requires an actual command execution with recorded output. `PROJECT_STATUS.md` §7 is the single source of truth for current results.
