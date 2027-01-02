# API_DOCUMENTATION — Study with Elysia

Base path: `/api`. All responses are JSON with `Content-Type: application/json; charset=utf-8` and security headers from `SECURITY.md`.

## Conventions

- **Success:** `200` / `201` with `{ "data": <payload> }`.
- **Error:** `{ "error": { "code": "SCREAMING_SNAKE_CASE", "message": "..." , "details"?: [...] } }`. Internal exceptions return `500` with code `INTERNAL_ERROR` and a neutral message; no stack traces, SQL or secret values.
- **Auth:** `Authorization: Bearer <Firebase ID token>` on protected routes. The Worker verifies RS256 signature, issuer, audience, expiry and subject, then resolves the server-side user record and role from D1.
- **Validation:** request bodies/queries validated with shared dependency-free schemas (`src/shared/schemas.ts`); invalid input returns `400` with code `VALIDATION_ERROR` and field-level `details`.
- **Rate limiting:** in-memory token bucket per client IP on sensitive endpoints; `429` with `RETRY_LATER` and `Retry-After` header. Production should add Cloudflare WAF rate-limit rules because in-memory state is per-isolate.
- **Pagination:** collection endpoints accept `?page=` (1-based) and `?limit=` (max 50) and return `{ items, total, page, limit }`. No unbounded table loads.

## Endpoints (Phase 1)

| Method | Path | Auth | Request | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/health` | None | — | `{ status: "ok", timestamp }` |
| `GET` | `/api/config` | None | — | `{ firebase: { apiKey, authDomain, projectId, appId } \| null, emailResetEnabled: boolean, aiAvailable: boolean }` (public non-secret identifiers; serves the client so no keys are bundled) |
| `POST` | `/api/auth/session` | Bearer Firebase ID token | optional `{ displayName?: string }` (used only on first provisioning) | `201` on first provisioning, `200` afterwards: `{ user: { id, email, displayName, role, status, timezone, createdAt }, profile: { dailyGoalMinutes, preferredHskVersion } }` |
| `GET` | `/api/me` | Bearer Firebase ID token | — | `{ user, profile }` |
| `PATCH` | `/api/me/profile` | Bearer Firebase ID token | `{ displayName?: string, dailyGoalMinutes?: number, timezone?: string }` (at least one field) | `{ user, profile }` |
| `POST` | `/api/me/password-change` | Bearer Firebase ID token | `{}` (no credentials) | `{ changed: true }` — client-confirmed audit event after Firebase `updatePassword` succeeds (see note) |

### Notes on authentication flows

- **Registration, login, logout and in-session password change** are performed with the Firebase Authentication client SDK (`firebase/auth`) against Firebase Auth Spark; the client reauthenticates with the current password and calls `updatePassword` directly. The Worker never receives passwords. It verifies the resulting ID token and provisions/loads the application user in D1. This avoids executing password hashing inside the 10 ms Workers Free CPU budget (§6.2).
- **Forgot/reset password by email** is not enabled until a verified sending domain or approved zero-domain email path is configured (§17 #5). `emailResetEnabled` is `false`; the UI displays a clear unavailable state rather than a fake success message.
- **Access denial:** missing, malformed, expired or invalid tokens return `401 UNAUTHENTICATED`; a valid token for a suspended user returns `403 ACCOUNT_SUSPENDED`; role checks return `403 FORBIDDEN`.
- **§6.2 note:** after bundle optimization, Workers Free token verification CPU is typically 4–6 ms with occasional cold-isolate spikes of 10–16 ms (above the 10 ms budget). Owner accepted this residual risk; see `PROJECT_STATUS.md` §7–8.

## Endpoints (Phase 2 slice 1)

All require a verified Bearer Firebase ID token. Collection responses are paginated: `{ items, total, page, limit }`.

| Method | Path | Auth | Query / Body | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/dictionary` | Bearer | `q`, `page`, `limit` (≤50), `hskLevel`, `source` (`hsk` \| `cvdict`) | Paginated `VocabularyEntry` (search Chinese prefix, toneless/numbered Pinyin prefix, Vietnamese substring; records search history; internal source values stay server-side) |
| `GET` | `/api/vocabulary` | Bearer | same as `/api/dictionary` | Paginated `VocabularyEntry` |
| `GET` | `/api/vocabulary/:id` | Bearer | — | `VocabularyEntry` with `isFavorite` |
| `POST` | `/api/vocabulary` | Bearer + **admin** | `createVocabularySchema` | `201` `VocabularyEntry`; `403 FORBIDDEN` for students |
| `GET` | `/api/courses` | Bearer | — | Array of `CourseDetail` |
| `GET` | `/api/courses/:slug` | Bearer | — | `CourseDetail` with levels/unit/lesson counts |
| `GET` | `/api/favorites` | Bearer | `page`, `limit` | Paginated owned favorites |
| `POST` | `/api/favorites/:entryId` | Bearer | — | `{ favorited: true }` (ownership scoped by session) |
| `DELETE` | `/api/favorites/:entryId` | Bearer | — | `{ favorited: false }` |
| `GET` | `/api/search-history` | Bearer | — | `{ items }` (owned history, latest 10) |

## Endpoints (Phase 2 slice 2)

| Method | Path | Auth | Query / Body | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/grammar` | Bearer | `q`, `hskLevel`, `page`, `limit` | Paginated grammar entries with `isBookmarked` |
| `GET` | `/api/grammar/:id` | Bearer | — | Grammar detail with `examples` |
| `POST` | `/api/grammar` | Bearer + **admin** | grammar fields | `201 { id }` |
| `POST` / `DELETE` | `/api/grammar/:id/bookmark` | Bearer | — | `{ bookmarked }` (ownership scoped) |
| `GET` | `/api/lessons/:id` | Bearer | — | Lesson objectives + linked vocabulary + grammar |
| `GET` | `/api/placement/questions` | Bearer | — | `{ items }` (correct answers stripped) |
| `POST` | `/api/placement/submit` | Bearer | `{ answers: number[] }` (6 indices 0–3) | `201` server-scored `PlacementScore`, persisted |
| `GET` | `/api/placement/latest` | Bearer | — | Latest `PlacementScore` or `null` |

## Endpoints (Phase 4 — Flashcards SRS)

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/flashcards/decks` | Bearer | — | `{ items }` with `card_count`, `due_count` |
| `POST` | `/api/flashcards/decks` | Bearer | `{ name, hskLevel }` | `201 { id, cardCount }` (≤20 official HSK words) |
| `GET` | `/api/flashcards/due` | Bearer | `deckId?` | `{ items }` of due cards |
| `POST` | `/api/flashcards/:id/review` | Bearer | `{ rating: 1..4 }` | Server-computed SM-2 `dueAt`, `easeFactor`, `intervalDays`, `repetitions`; every event persisted in `review_logs` |
| `GET` | `/api/flashcards/stats` | Bearer | — | `{ totalReviews, retentionPercent, dueNow, definition }` |

## Endpoints (Phase 3 — Dashboard)

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| `GET` | `/api/dashboard` | Bearer | `{ metrics: { totalReviews, dueNow, retentionPercent, reviewedWords, favoritesCount }, recentReviews, definitions }` — every metric computed from persisted rows with written definitions; no fabricated study time or streak |

## Endpoints (Phase 6 — Official HSK 1 sample)

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| `GET` | `/api/exams/official-hsk1` | Bearer | `{ items, source }` — 10 official reading questions (Q26–30 + Q36–40) **without** correct answers |
| `POST` | `/api/exams/official-hsk1/submit` | Bearer | `{ correctCount, totalQuestions, details }` — server-side scoring, persisted `exam_attempts` |

## Endpoints (Phase 5 — YouTube Studio)

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/video` | Bearer | — | `{ items }` owned videos with note/track counts |
| `POST` | `/api/video` | Bearer | `{ youtubeId (11 chars), title? }` | Video resource |
| `GET` | `/api/video/:id` | Bearer | — | Video + latest user-provided cues + notes |
| `POST` | `/api/video/:id/subtitles` | Bearer | `{ content }` VTT/SRT ≤200 KB | `{ provenance: 'user_provided', format, cueCount, cues }` |
| `POST` | `/api/video/:id/notes` | Bearer | `{ startSec, sentence, note }` | `201` note |
| `DELETE` | `/api/video/notes/:noteId` | Bearer | — | `{ deleted: true }` (ownership scoped) |

## Planned endpoint groups (added per phase)

`/api/video`, `/api/exams`, `/api/mistakes`, `/api/analytics`, `/api/ai`. Each group follows the same response/error/pagination contract and enforces server-side ownership.
