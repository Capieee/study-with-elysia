# API_DOCUMENTATION — Study with Elysia

Base path: `/api`. All responses are JSON with `Content-Type: application/json; charset=utf-8` and security headers from `SECURITY.md`.

## Conventions

- **Success:** `200` / `201` with `{ "data": <payload> }`.
- **Error:** `{ "error": { "code": "SCREAMING_SNAKE_CASE", "message": "..." , "details"?: [...] } }`. Internal exceptions return `500` with code `INTERNAL_ERROR` and a neutral message; no stack traces, SQL or secret values.
- **Auth:** `Authorization: Bearer <Firebase ID token>` on protected routes. The Worker verifies RS256 signature, issuer, audience, expiry and subject, then resolves the server-side user record and role from D1.
- **Validation:** request bodies/queries validated with Zod; invalid input returns `400` with code `VALIDATION_ERROR` and field-level `details`.
- **Rate limiting:** in-memory token bucket per client IP on sensitive endpoints; `429` with `RETRY_LATER` and `Retry-After` header. Production should add Cloudflare WAF rate-limit rules because in-memory state is per-isolate.
- **Pagination:** collection endpoints accept `?page=` (1-based) and `?limit=` (max 50) and return `{ items, total, page, limit }`. No unbounded table loads.

## Endpoints (Phase 1)

| Method | Path | Auth | Request | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/health` | None | — | `{ status: "ok", timestamp }` |
| `GET` | `/api/config` | None | — | `{ firebase: { enabled, apiKey, authDomain, projectId, appId } \| null, emailResetEnabled: false }` (public client config only; no secrets) |
| `POST` | `/api/auth/session` | Bearer Firebase ID token | optional `{ displayName?: string }` (used only on first provisioning) | `{ user: { id, email, displayName, role, status, timezone, createdAt }, profile: { dailyGoalMinutes } }` |
| `GET` | `/api/me` | Bearer Firebase ID token | — | `{ user, profile }` |
| `PATCH` | `/api/me/profile` | Bearer Firebase ID token | `{ displayName?: string, dailyGoalMinutes?: number, timezone?: string }` | `{ user, profile }` |
| `POST` | `/api/me/password-change` | Bearer Firebase ID token | `{ currentPassword: string, newPassword: string }` | `{ changed: true }`; delegated to Firebase Auth client SDK + server audit event (see note) |

### Notes on authentication flows

- **Registration, login, logout and in-session password change** are performed with the Firebase Authentication client SDK (`firebase/auth`) against Firebase Auth Spark. The Worker verifies the resulting ID token and provisions/loads the application user in D1. This avoids executing password hashing inside the 10 ms Workers Free CPU budget (§6.2).
- **Forgot/reset password by email** is not enabled until a verified sending domain or approved zero-domain email path is configured (§17 #5). The UI MUST display a clear unavailable state rather than a fake success message.
- **Access denial:** missing, malformed, expired or invalid tokens return `401 UNAUTHENTICATED`; a valid token for a suspended user returns `403 ACCOUNT_SUSPENDED`; role checks return `403 FORBIDDEN`.

## Planned endpoint groups (added per phase)

`/api/courses`, `/api/vocabulary`, `/api/grammar`, `/api/dictionary`, `/api/flashcards`, `/api/video`, `/api/exams`, `/api/mistakes`, `/api/analytics`, `/api/ai`. Each group follows the same response/error/pagination contract and enforces server-side ownership.
