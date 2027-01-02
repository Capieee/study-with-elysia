# SECURITY — Study with Elysia

## Controls implemented (Phase 1)

| Threat | Control |
|---|---|
| Weak password hashing inside Workers Free CPU limit | Password hashing performed by Firebase Authentication (Spark), outside the 10 ms Worker budget; no custom or lowered KDF. §6.2 CPU measurement of Worker token verification + D1 writes still pending on real Workers. |
| Forged / expired / cross-project tokens | Native Web Crypto `RSASSA-PKCS1-v1_5` verification with JWKs converted from Google X.509 public keys, `alg = RS256`, pinned `iss = https://securetoken.google.com/<FIREBASE_PROJECT_ID>`, `aud = <FIREBASE_PROJECT_ID>`, `exp`, `sub`, `auth_time`; public keys cached in D1 only for their `Cache-Control` max-age. |
| Privilege escalation / IDOR | Role (`student` / `admin`) and account status loaded from D1 using the verified `firebase_uid`; never accepted from the client. All private queries scope by the server-resolved `user.id`. |
| SQL injection | D1 prepared statements with bound parameters; no string-concatenated SQL for user input. |
| XSS | React automatic escaping, no `dangerouslySetInnerHTML`; strict CSP on responses; user content treated as untrusted. |
| CSRF | Bearer-token Authorization header (not cookie-authenticated state); no ambient cookie credentials on API routes. |
| Brute force / abuse | In-memory per-IP token-bucket rate limiting on `/api/auth/session` and `/api/me/*`; Zod input limits; Firebase Auth provides its own anti-abuse controls. |
| Secret / backend leakage | Public `/api/config` returns only non-secret Firebase Web identifiers; **no API keys, SQL, schema or internal source enums in frontend env variables or client bundle**; public source codes (`hsk`, `cvdict`) are translated server-side; `npm run build` runs `scripts/check-client-leaks.mjs` which fails on forbidden tokens in `dist-client`; server secrets only via Wrangler secrets / `.dev.vars`. |
| Credential exposure | Passwords are sent only by the browser to Firebase Auth; the Worker never receives, logs or stores passwords, and `/api/me/password-change` accepts no credential fields. |
| Error information disclosure | Centralized error envelope; unknown errors return `500 INTERNAL_ERROR` with no internals; logs never include credentials, tokens or secrets. |
| Clickjacking / MIME sniffing / referrer leakage | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, CSP. |

| Content write authorization | `POST /api/vocabulary` uses `requireRole('admin')`; role read from D1 via verified `firebase_uid`, never from client. |
| User data ownership | `user_favorites`, `search_history`, `video_notes` and video resources are scoped by server-resolved `session.user.id`; like-wildcards in search input are escaped. |
| Untrusted subtitle / embed input | YouTube IDs validated against `^[A-Za-z0-9_-]{11}$`; user VTT/SRT capped at 200 KB and parsed into structured cues (never rendered as HTML); CSP `frame-src` allows only `youtube-nocookie.com`/`youtube.com`; no third-party captions fetched or video rehosted. |

## Known risks and outstanding work

1. **§6.2 CPU exposure (owner accepted residual risk, 2026-12-30):** after shrinking the Worker bundle from 1,037 KB to 73 KB, Firebase ID token verification typically measures 4–6 ms CPU with occasional cold-isolate spikes of 10–16 ms on Workers Free (10 ms limit). No requests were rejected in testing thanks to isolate flexibility, but this is not guaranteed at scale.
2. **In-memory rate limiting is per-isolate** and does not provide global enforcement on Workers Free. Add Cloudflare WAF rate-limit rules before public launch at scale.
2. **Public repository:** must enable secret scanning and never commit `.dev.vars`, service-account JSON or API keys.
3. **Password reset unavailable** until an approved email path exists (§17 #5); no fabricated success responses.
4. **External Auth dependency (Firebase):** availability and free-tier terms (50,000 MAU, no inactivity pause on Spark) must be re-verified before launch; account recovery depends on Google's service.
5. **§6.2 measurement:** Worker CPU time for token verification + D1 operations must be measured via `wrangler tail` on a real Workers Free deployment before public traffic.
6. **User content, subtitles and AI output** must be treated as untrusted in later phases; CSP and output encoding will be tightened then.
7. **Account deletion and retention** remain `[OPEN]` (§17 #8) and are required before public launch.
8. **Dictionary search rate limiting:** `/api/dictionary` and `/api/vocabulary` are authenticated but not individually rate-limited yet; add per-user search limits or WAF rules before high traffic to protect D1 Free row-read quota.
