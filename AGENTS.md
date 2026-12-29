# AGENTS.md — Study with Elysia

Permanent rules and product/engineering specification. Read this file completely before any work.

**Status of this document:** specification only. Nothing described here is implemented unless `PROJECT_STATUS.md` says so with evidence.

**Keywords:** MUST / MUST NOT = mandatory. SHOULD = expected unless a reason is documented. MAY = optional. `[PROPOSAL]` = not approved; ask the owner before adopting. `[OPEN]` = undecided (see §17).

## 1. Identity and vision

| Property | Value |
|---|---|
| Official name | **Study with Elysia** (use no other product name) |
| Category | Online Chinese (Mandarin) learning platform, responsive web app |
| Audience | Learners of Mandarin |
| UI language | Vietnamese |
| Learning language | Simplified Chinese, extensible to Traditional |
| Learning support | Chinese, Pinyin, Vietnamese |
| AI assistant | Elysia |
| Deployment / access | Cloudflare; public URL in a browser, no native install |

**Elysia** is part of the product identity and the in-product AI learning assistant. It is NOT the external AI Coding Agent that builds the software.

Vision: a coherent learning environment to study systematically, practice consistently, monitor progress and improve real ability: learning paths, HSK-oriented material, vocabulary, grammar, dictionary, flashcards with spaced repetition, video learning, four-skill exercises, exams, analytics, mistake tracking, AI tutoring, and later teacher/classroom management. Educational value outranks feature count.

### Decision priority (higher wins unless the owner approves an exception)
1. Correctness and reliability
2. Security and data integrity
3. Performance and smoothness
4. Usability and accessibility
5. Educational effectiveness
6. Visual quality and consistency
7. Feature breadth and extensibility

## 2. Users, roles, devices

Initial focus is individual learners. The architecture SHOULD allow teachers, classes and organizations later. MUST NOT build multi-organization features in the MVP without a clear technical need.

| Role | Permissions |
|---|---|
| Student | Manage own account and preferences; access available courses; study vocabulary/grammar; dictionary; flashcards; exercises; exams; progress; notes; mistakes; Elysia. Accesses **only own** private data unless an explicit sharing feature exists. |
| Teacher (future) | Manage classes, add students, assign exercises, monitor progress, review performance, manage teaching materials. Permissions defined separately from Student. |
| Admin | Manage users, content, courses, vocabulary, grammar, exercises, system settings, administrative reports. |

- All authorization MUST be enforced server-side. MUST NOT trust a role or user ID sent by the frontend.

**Devices:** Windows, macOS, iPhone, iPad, Android phones/tablets. **Browsers:** current Chrome, Edge, Safari, Firefox where technically feasible. Responsive design is mandatory; mobile-first MUST NOT produce a poor desktop experience.

## 3. Functional requirements

Cross-cutting: every feature has real persistence where state matters, plus loading, empty and error states. No fabricated data.

### 3.1 Authentication and account (AUTH)
- Registration, login, logout, forgot/reset password, password change, session management, profile management, account status, role-based authorization.
- Validate credentials on the server; store passwords with an appropriate secure hash; use secure sessions; protect sensitive endpoints (rate limiting); meaningful validation errors; handle expired sessions; block unauthorized access to protected pages.
- The UI MUST NOT show a logged-in state before the server confirms it.
- Password reset needs email delivery. Document provider, configuration and deployment dependencies; do not assume it works until tested. See §6.2.

### 3.2 Dashboard (DASH)
- Overview: current level and course, completion %, total study time, vocabulary learned, lessons completed.
- Consistency: current and longest streak, weekly activity, daily goals, study calendar.
- Reviews: due today, overdue, upcoming, completion statistics.
- Performance: listening, speaking, reading, writing, recent exam results, mistake frequency.
- Recommendations: next lesson, vocabulary to review, weak grammar, exercises.
- All figures MUST come from persisted data. No hardcoded progress or artificial streaks. With no data, show onboarding/empty state.

### 3.3 Courses and learning path (COURSE)
- Initial priority HSK 1–6; content model MUST support HSK 7–9 later.
- Hierarchy: Course → Level → Unit → Lesson → Learning Content.
- A lesson can hold objectives, vocabulary, grammar, explanations, examples, audio, exercises, related material, completion status.
- Resume, completion, history, progress, optional prerequisites, search and filtering.
- Version content where appropriate. Every HSK-tagged item MUST record its **syllabus version** (see §6.1).
- MUST NOT label user-created or third-party content as official HSK material unless verified.
- Support both structured curriculum and topic-based learning.

### 3.4 Vocabulary (VOCAB)
- Fields: simplified, traditional (if available), Pinyin, tones, Vietnamese meaning, part of speech, example sentences with Pinyin and translation, audio, HSK level, topic, synonyms, antonyms, related words.
- Search by Chinese, Pinyin, Vietnamese; filtering; detail view; favorites; personal lists; search history; related words.
- Search MUST be indexed/paginated, never full-table loads. Handle Unicode, Chinese, Vietnamese diacritics and tone marks correctly. [PROPOSAL] also match toneless and numbered Pinyin (`ni hao`, `ni3 hao3`).
- Audio and metadata MAY be missing; the UI MUST handle that.

### 3.5 Grammar (GRAM)
- Organize by HSK level, category, difficulty, topic.
- Entry: structure, usage, sentence patterns, Chinese examples, Pinyin, Vietnamese, common mistakes, comparisons, related exercises.
- Search, filter, bookmark, review studied topics, practice. Explanations MUST be clear and consistent.

### 3.6 Dictionary (DICT)
- Unified Chinese–Vietnamese dictionary: search by Chinese, Pinyin, Vietnamese; word details, examples, related grammar/vocabulary, favorites, history.
- Data model SHOULD allow more languages later.
- MUST NOT depend on an external API or dataset without documenting availability, limits, license and cost.

### 3.7 Flashcards and spaced repetition (SRS)
- Card: front, back, Chinese, Pinyin, Vietnamese, example, audio if available, learning status.
- Create decks, add vocabulary, review, rate recall, review due cards, history, retention, preferences.
- Implement a real scheduling algorithm. Evaluate FSRS (compatibility, maintainability, data needs, correctness); do not adopt it for popularity.
- Backend MUST persist every review event and compute the next due date from real history. Frontend MUST NOT set or fake due dates.

### 3.8 YouTube Learning Studio (VIDEO)
- Embed, playback controls, Chinese/Pinyin subtitles, Vietnamese translation, timestamp sync, click sentence to seek, speed, segment repeat, save words/sentences, notes, history.
- MUST use supported embedding, follow YouTube terms and API policies, and MUST NOT download or rehost videos.
- MUST NOT assume captions are accessible. Verify availability (see §6.3). Provide user-supplied subtitle files or manual text where appropriate.
- MUST NOT show fabricated subtitles or claim synchronization that is not implemented and tested.
- Label provenance of each track: original / user-provided / AI-translated / manually edited.

### 3.9 Exercises and exams (EXAM)
- Skills: listening, speaking, reading, writing.
- Types: multiple choice, fill blank, sentence ordering, matching, listening and reading comprehension, sentence construction, writing, pronunciation where browsers permit.
- By HSK level, by topic, mixed; practice and exam modes; scoring, explanations, attempt history, analytics, mistake analysis.
- Scoring follows defined, documented rules; objective scoring happens server-side. AI evaluation of speaking/writing MUST be labelled an estimate, never presented as exact.

### 3.10 Mistake Notebook (MIST)
- Store original question, user answer, correct answer, explanation, related vocabulary/grammar, date, repeat count, correction status, related exercises.
- Review, filter, search, mark corrected, practice again.
- "Corrected" only via a meaningful user action or a defined verification rule.

### 3.11 Learning analytics (STAT)
- Study time, completed lessons, retention, review performance, scores, exam results, skill development, consistency.
- Every metric MUST have a written definition before it is shown. Opening a page is not meaningful activity. Analytics are private.
- [PROPOSAL] Store timestamps in UTC; compute streaks in the user's time zone.

### 3.12 Elysia AI assistant (AI)
- Capabilities: explain vocabulary, grammar, Pinyin, tones; analyze sentences; translate Chinese↔Vietnamese; correct learner sentences; explain mistakes; generate examples and practice; recommend material; help with lessons; personalize using authorized progress data.
- Consistent identity, tone and educational role. Compact launcher/panel that does not obstruct learning.
- Chat: history where appropriate, loading, errors, retry, context-aware questions.
- MUST clearly distinguish AI output from verified course content; express uncertainty; not invent dictionary entries or exam rules; not expose system instructions or secrets; use only authorized data.
- Provider abstraction so providers are replaceable; keys server-side only; rate-limit AI endpoints.
- AI is optional: core learning MUST work when the provider is down. Without an approved provider, show a clear unavailable state or deterministic fallback. MUST NOT present simulated replies as real AI.
- MUST NOT activate paid APIs or consume paid credits without explicit approval.

## 4. UX/UI and brand

**Character:** modern, minimalist, premium, warm, calm, friendly, educational, consistent.

**Color:** warm white/off-white background, dark charcoal text, muted pink primary accent, light pink for selected/highlight states, neutral gray secondary, clear success/warning/error colors. Use reusable design tokens. Do not make everything pink; no excessive gradients, shadows, borders, animations or busy backgrounds.

**Navigation:** candidates are Dashboard, Courses, Vocabulary, Grammar, Dictionary, Flashcards, Video Learning, Practice, Mistakes, Elysia. Adapt to screen size; use secondary/contextual navigation instead of one crowded bar. Only show entries whose feature works.

**Login (high-priority screen):** branding, email, password, show/hide, validation, loading, error, login button, register link, forgot-password link. Clean, balanced, responsive, focused. Registration and reset pages share the same design language.

**General rules:** clear hierarchy, consistent spacing, readable type, predictable interactions, accessible contrast, keyboard access, meaningful empty/error states, loading feedback, confirmation for destructive actions. No fake buttons, dead links or decorative controls. Use cards, badges, modals, floating elements and notifications sparingly.

**Typography:** correctly render Simplified/Traditional Chinese, tone marks, Vietnamese diacritics and Latin; use proper font fallbacks and `lang` attributes (`vi`, `zh-Hans`, `zh-Hant`); readable on small screens.

## 5. Architecture

### 5.1 Preferred stack (a starting point, not a mandate)
| Layer | Preference |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui or equivalent |
| Backend | Cloudflare Workers with Hono or another Workers-compatible framework |
| Database | Cloudflare D1 with Drizzle ORM |
| Auth | Evaluate Better Auth or another compatible solution |
| Storage | Cloudflare R2 only when files are genuinely required |
| Anti-bot | Cloudflare Turnstile where appropriate |
| Deploy | Workers, Wrangler, GitHub-based CI/CD where suitable |

Before pinning versions or integrating: check current official docs, Workers/runtime/database compatibility, maintenance, license, cost and usage limits. No outdated libraries, unnecessary infrastructure or unapproved paid resources.

### 5.2 Structure
- Separate UI components, pages, business logic, API routes, auth, data access, validation, external integrations, AI abstraction, shared types, configuration.
- No business logic in UI components; no oversized or tightly coupled modules.
- Typed frontend↔backend contracts; shared validation schemas; validate at every boundary; do not duplicate business rules.
- TypeScript strict where practical; consistent naming; small modules; centralized config; explicit error handling; record decisions; no speculative abstractions.

### 5.3 API
Clear naming, correct HTTP methods and status codes, input validation, authentication and authorization middleware, one response/error format, pagination for large collections, rate limiting for sensitive operations. Never rely only on frontend validation. Document in `API_DOCUMENTATION.md`.

### 5.4 Data
Conceptual entities (create only when needed): users, profiles, roles, permissions, courses, course_levels, units, lessons, vocabulary, grammar, examples, flashcard_decks, flashcards, review_logs, learning_progress, study_sessions, exercises, questions, answers, exam_attempts, mistakes, notes, favorites, ai_conversations, teachers, classes, organizations.

Required: primary and foreign keys, unique constraints, indexes, consistent timestamps, ownership checks, migration history, referential integrity, safe deletion policy, backup and recovery plan. Do not overengineer the MVP. Document in `DATABASE_SCHEMA.md`.

## 6. Verified external constraints (checked 2026-12-30; re-verify before relying)

### 6.1 HSK syllabus transition
- A new HSK 3.0 syllabus (nine levels) was published November 2025, marked for implementation July 2026. Third-party sources report the first regular new-format exams on 2026-12-13. Confirm on the official site (chinesetest.cn).
- New and old (2.0) word lists differ substantially per level. **Do not mix them.** The target version for HSK 1–6 is `[OPEN]` (§17).
- Reference (secondary): https://en.wikipedia.org/wiki/Zhongwen_Shuiping_Kaoshi

### 6.2 Password hashing on Workers
- Workers Free limits CPU to 10 ms per HTTP request; Paid defaults to 30 s: https://developers.cloudflare.com/workers/writing-workers/resource-limits/
- Better Auth's default scrypt hashing has been reported to exceed the Free limit: https://github.com/better-auth/better-auth/issues/8860
- MUST measure sign-up/sign-in CPU time on a real Workers environment (local dev does not enforce the limit). Options: paid plan (needs approval), or another authentication method (architecture change, needs approval). MUST NOT weaken hashing to fit the limit.

### 6.3 YouTube captions
- The Data API `captions.download` requires permission to edit the video: https://developers.google.com/youtube/v3/docs/captions/download
- Therefore do not plan on fetching captions of third-party videos through the official API. Baseline: user-provided subtitle files or text.

### 6.4 Dictionary data candidates
- CC-CEDICT (Chinese–English) and CVDICT (Chinese–Vietnamese, by Phong Phan) are reported as CC BY-SA 4.0: https://github.com/ph0ngp/linglook
- Verify license at the source before import. Attribution and share-alike obligations apply. One downstream project reports CVDICT meanings as machine-translated then reviewed, so sample-check quality.
- These do not provide a complete curriculum (lessons, grammar, exercises, audio).

## 7. Security, privacy, reliability

**Threats to address:** SQL injection, XSS, CSRF, brute force, session theft, IDOR, privilege escalation, unauthorized API access, secret leakage, sensitive data exposure, AI endpoint abuse.

**Required controls:** server-side authentication, authorization, role and ownership checks; secure password hashing and sessions; input validation; output encoding; rate limiting; secret management; security headers; errors that hide internals; logs without credentials or secrets. Treat user content, subtitles and AI output as untrusted. No API keys in frontend env variables or bundles.

**Privacy:** collect only needed data; protect account data, learning history, notes, analytics, AI conversations; no personal data on public endpoints; document retention and deletion.

**Reliability:** handle network, API and database failures, expired sessions, missing content, unavailable AI and external services gracefully. An optional integration MUST NOT crash unrelated features. Do not swallow errors.

## 8. Performance
Target ordinary devices and unstable networks: code splitting, lazy loading, bundle control, efficient queries, pagination, search debouncing, appropriate caching, fewer redundant calls and re-renders, efficient and responsive media, no heavy animation. Justify large dependencies. No premature optimization that hurts clarity.

## 9. Roadmap

Work in order; verify each phase before the next. Do not skip ahead without approval.

| Phase | Scope | Exit criteria |
|---|---|---|
| 0 Audit and foundation | Inspect repo, Git, code, docs, dependencies, Cloudflare config; decide new vs existing; define architecture, data, design system, security, testing; resolve blocking §17 items | Audit, architecture plan, initial data model, design principles, roadmap, `PROJECT_STATUS.md`; no existing work overwritten |
| 1 Infrastructure and auth | Frontend/backend foundation, Cloudflare config, database, migrations, authentication, authorization, login, register, logout, password reset, protected routes | Auth flows and access denial tested; §6.2 measured |
| 2 Learning content | Course structure, HSK levels, lessons, vocabulary, grammar, dictionary, search, content management foundation | Real licensed content browsable and searchable; admin-only writes |
| 3 Dashboard and progress | Dashboard, statistics, streak, goals, study sessions, course progress, history, resume | Every metric defined and computed from stored data; widgets for later features hidden or empty |
| 4 Flashcards and SRS | Decks, cards, review sessions, scheduling, history, retention | Scheduler unit-tested; due dates computed server-side |
| 5 YouTube Studio | Embed, subtitle management, Pinyin, translation, sync, sentence navigation, saving words, notes | Works with user-provided subtitles; sync tested |
| 6 Exercises and exams | Question system, engine, listening, reading, writing, feasible speaking, exams, scoring, results, mistake analysis | Scoring tested; attempts persisted |
| 7 Elysia AI and Mistake Notebook | Assistant UI, provider abstraction, server integration, conversations, context help, notebook, recommendations | Approved provider only; core app works with AI off |
| 8 Teachers and organizations (only when approved) | Teachers, classes, enrollment, assignments, monitoring, organizations, admin reporting | Permission tests across classes |
| 9 Production readiness | Security and performance audits, responsive, accessibility, integration and E2E tests, backup verification, deployment and public URL verification, error monitoring, config review | All verified with evidence; a successful build alone is not enough |

Note: Phase 6 should persist attempts in a form Phase 7's Mistake Notebook can use.

## 10. Testing

| Level | Covers |
|---|---|
| Unit | Business logic, validation, learning calculations, SRS scheduling, permission checks, data transformation |
| Integration | API routes, database, authentication, authorization, progress, flashcard review |
| E2E | Register → log in → dashboard → start lesson → save vocabulary → review flashcards → complete exercise → view progress → log out (grows as phases ship) |
| Responsive | Important screens on desktop, tablet, mobile |
| Security | Unauthorized access rejected; no cross-user data access; no role escalation; invalid input rejected; no credentials exposed |

Report each item as exactly one of: **Not implemented / Not tested / Failed / Passed**. "Passed" requires an actual execution.

## 11. Documentation

Maintain as the project evolves; do not create empty placeholders.

| File | Content |
|---|---|
| `README.md` | Overview, features, stack, prerequisites, install, local dev, environment config, testing, deployment |
| `AGENTS.md` | This specification |
| `PROJECT_STATUS.md` | Current phase, completed milestones, current work, pending work, known issues, test results, technical decisions, risks, next action |
| `CHANGELOG.md` | Meaningful changes |
| `ARCHITECTURE.md` | Architecture and design decisions |
| `DATABASE_SCHEMA.md` | Tables, relationships, constraints, migrations |
| `API_DOCUMENTATION.md` | Endpoints, auth, requests, responses, errors |
| `SECURITY.md` | Controls, known risks, outstanding work |
| `DEPLOYMENT.md` | Cloudflare setup, environments, secrets, bindings, procedures |
| `TESTING.md` | Strategy and how to run |

## 12. Before every development session
1. Read `AGENTS.md`.
2. Read `PROJECT_STATUS.md` if present.
3. Inspect repository structure.
4. Inspect Git status.
5. Review relevant existing implementation.
6. Identify the current phase.
7. Identify the next approved task.
8. Avoid duplicating existing functionality.
9. Identify destructive or risky operations.
10. Present a concise plan when appropriate.

## 13. Development rules
**Do:** work incrementally in small testable changes; preserve existing work; follow the architecture; type strictly; validate input; handle errors; test; update documentation; keep `PROJECT_STATUS.md` accurate.

**Never:** delete code without justification and approval; rewrite the project unnecessarily; change major architecture without approval; add unnecessary dependencies or abstractions; create fake features, fake data or nonfunctional buttons; pretend integrations work; hardcode credentials or commit secrets; claim unexecuted tests passed; deploy or create paid services without approval; delete production data without explicit approval. Test fixtures are allowed only if clearly labelled and kept out of production.

## 14. Approval boundaries
Ordinary reversible work within the approved task is allowed. **Stop and ask** before: paid resources or APIs, buying domains, billing changes, deleting production data, destructive migrations, making a repository public, publishing sensitive information, deploying (especially breaking changes), high-impact authentication/security changes, or anything risking irreversible loss or unexpected cost.

## 15. Definition of Done
Behavior implemented; UI functional; backend and persistence correct where required; validation, authentication and authorization work; loading, empty and error states exist; relevant tests executed; no known critical regression; build succeeds; documentation and `PROJECT_STATUS.md` updated. **A visual mockup is not a completed feature.**

## 16. Conflicts
If code, documents and this file disagree, do not silently choose. Report the conflict and ask. Existing code shows what is implemented; this file states what is required.

## 17. Open decisions (ask the owner; do not assume)

| # | Question | Needed by | [PROPOSAL] |
|---|---|---|---|
| 1 | Which phases form the MVP? | Phase 0 | Phases 1–4 |
| 2 | HSK syllabus version for 1–6? | Phase 2 | New 3.0 (2025 syllabus), with version field |
| 3 | Source and license of vocabulary, grammar, exercises, audio? Who reviews quality? | Phase 2 | Evaluate §6.4; start with HSK 1 only |
| 4 | Paid Workers plan acceptable, or change auth method? | Phase 1 | Measure first, then decide |
| 5 | Email provider and sending domain for password reset? | Phase 1 | Compare current free tiers |
| 6 | Is email verification required at registration? | Phase 1 | Yes, if email is available |
| 7 | Which AI provider and budget? | Phase 7 | Decide later; keep abstraction |
| 8 | Account deletion and data retention periods? | Before public launch | Self-service deletion |

Record each answer in `PROJECT_STATUS.md` under technical decisions.
