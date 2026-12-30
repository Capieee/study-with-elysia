# DATABASE_SCHEMA — Study with Elysia

Engine: Cloudflare D1 (SQLite), accessed via prepared SQL statements on the hot path; Drizzle schema definitions are kept for documentation/tooling. All timestamps are UTC ISO-8601 text (`YYYY-MM-DDTHH:mm:ss.sssZ`). Foreign keys are enabled (`PRAGMA foreign_keys = ON` on connections where supported; enforced in application queries as well). Migration history is tracked in `d1_migrations` by Wrangler.

## Migration 0001 — Foundation and authentication (Phase 1)

### `users`
| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `id` | TEXT | PRIMARY KEY (UUID v4) | Internal application user ID |
| `firebase_uid` | TEXT | NOT NULL, UNIQUE | Verified Firebase Auth `sub` |
| `email` | TEXT | NOT NULL, UNIQUE, COLLATE NOCASE | Lowercase normalized email |
| `display_name` | TEXT | NULL | Optional profile name |
| `role` | TEXT | NOT NULL DEFAULT `'student'` CHECK IN (`'student'`, `'admin'`) | Server-side role; never accepted from client |
| `status` | TEXT | NOT NULL DEFAULT `'active'` CHECK IN (`'active'`, `'suspended'`) | Account status |
| `timezone` | TEXT | NOT NULL DEFAULT `'Asia/Ho_Chi_Minh'` | User time zone for future streaks (§3.11) |
| `created_at` | TEXT | NOT NULL | UTC creation timestamp |
| `updated_at` | TEXT | NOT NULL | UTC last update |

Indexes: `idx_users_firebase_uid` (unique), `idx_users_email` (unique), `idx_users_role_status`.

### `user_profiles`
| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `user_id` | TEXT | PRIMARY KEY, REFERENCES `users(id)` ON DELETE CASCADE | Owner |
| `daily_goal_minutes` | INTEGER | NOT NULL DEFAULT `15` CHECK (`daily_goal_minutes` BETWEEN 5 AND 240) | Daily study goal |
| `preferred_hsk_version` | TEXT | NULL | Set once §17 #2 is decided |
| `created_at`, `updated_at` | TEXT | NOT NULL | UTC timestamps |

### `auth_events`
| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `id` | TEXT | PRIMARY KEY (UUID v4) | Event ID |
| `user_id` | TEXT | NULL, REFERENCES `users(id)` ON DELETE SET NULL | Resolved user, if any |
| `event_type` | TEXT | NOT NULL CHECK IN (`'sign_in'`, `'register'`, `'token_rejected'`, `'password_change'`) | Audit category |
| `ip_hash` | TEXT | NULL | SHA-256 of IP + server pepper; raw IP not persisted |
| `created_at` | TEXT | NOT NULL | UTC timestamp |

Indexes: `idx_auth_events_user_created (user_id, created_at)`, `idx_auth_events_created (created_at)`.

## Migration 0002 — Cached Firebase public keys (Phase 1 E2E hardening)

### `auth_key_cache`
| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY CHECK (`id = 1`) | Singleton row |
| `keys_json` | TEXT | NOT NULL | Converted RSA JWKs from Google's X.509 certs |
| `expires_at` | INTEGER | NOT NULL | Unix seconds from Google's `Cache-Control: max-age` |
| `updated_at` | TEXT | NOT NULL | UTC last write |

Allows cold Workers isolates to skip X.509-to-JWK conversion. Measured CPU still intermittently exceeds 10 ms on Workers Free (see `PROJECT_STATUS.md` §7–8).

## Planned entities (created when their phase ships, not before)

- Phase 2: `courses`, `course_levels`, `units`, `lessons`, `lesson_content`, `vocabulary`, `grammar`, `examples`, `favorites`, `search_history` — every HSK-tagged item MUST carry `syllabus_version`.
- Phase 3: `study_sessions`, `learning_progress`, `daily_goals`, `user_streaks`.
- Phase 4: `flashcard_decks`, `flashcards`, `review_logs` (every review event persisted; due date computed server-side).
- Phase 5: `video_resources`, `subtitle_tracks`, `video_notes`, `saved_sentences`, `video_history`.
- Phase 6: `exercises`, `questions`, `exam_attempts`, `answers`.
- Phase 7: `mistakes`, `ai_conversations`, `ai_messages`.

## Safety and retention

- No password hashes or Firebase tokens are stored in D1.
- Deletion policy (§17 #8 open): a user deletion must cascade to all owned private rows; no public endpoint exposes personal data.
- Backups: D1 Time Travel (7 days on Free). Restore procedure documented in `DEPLOYMENT.md`.
