# HATCH

## Engineering overview

Independent undergraduate software engineering project. The main design problem is preserving a project's development history while allowing its current state to evolve. Immutable published snapshots, explicit ranking rules, server-side validation and persistent feedback provide a concrete implementation of that workflow.

For technical review, start with the core loop, ranking, project layout and verification sections below. The application is intended for local evaluation; no live deployment is claimed. Verification results are historical project records, not a new independent audit.

HATCH is a developer community for sharing, testing, reviewing, and iterating on projects. It is built around the honest middle of the process: an idea, a rough prototype, a beta asking for a specific kind of feedback, and the next version that answers it.

The app is a production-minded Next.js reference implementation, not a hosted service. It has real authentication, MongoDB persistence, uploads, moderation, URL-driven discovery, and immutable project iterations. The interface uses a monochrome editorial system with a serif display accent; project artwork is allowed to carry color.

Last verified: **27 October 2026** with Node **22.14.0**.

---

## Application screenshots

Four views of the HATCH interface from the local application. These screenshots illustrate the interface; they are not evidence of a live deployment or real community activity.

![HATCH interface screenshot 1](hatch%20screenshots/Screenshot%202026-12-14%20184116.png)

| Interface view 2 | Interface view 3 |
| --- | --- |
| ![HATCH interface screenshot 2](hatch%20screenshots/Screenshot%202026-12-14%20184316.png) | ![HATCH interface screenshot 3](hatch%20screenshots/Screenshot%202026-12-14%20211951.png) |

![HATCH interface screenshot 4](hatch%20screenshots/Screenshot%202026-12-14%20212209.png)

---

## Contents

- [Application screenshots](#application-screenshots)

- [What is implemented](#what-is-implemented)
- [Stack](#stack)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Commands](#commands)
- [Routes](#routes)
- [How the core loop works](#how-the-core-loop-works)
- [Discovery and ranking](#discovery-and-ranking)
- [Security model](#security-model)
- [Uploads and media](#uploads-and-media)
- [Hosted demos and runnable projects](#hosted-demos-and-runnable-projects)
- [Seed data](#seed-data)
- [Project layout](#project-layout)
- [Verification results](#verification-results)
- [Known limitations](#known-limitations)
- [Deployment notes](#deployment-notes)

---

## What is implemented

- **Public discovery** — home feed, explore with filters, topics, project detail pages, public profiles, about page, search, sitemap, and robots.
- **Accounts** — signup, login, logout, password change, profile settings, avatars, public/private profiles, and session revocation.
- **Studio** — create projects, save drafts, edit current state, publish iterations, archive projects, and manage media.
- **Iteration history** — every published iteration is an immutable snapshot of the project at that moment. Editing a project changes its current state; only “Publish iteration” creates history.
- **Feedback** — threaded comments (two levels), helpful marks, resolved feedback, and linking feedback to the iteration that addressed it.
- **Social** — project and comment votes, bookmarks, follows, and notifications.
- **Moderation** — reports, an admin queue, hide/restore/archive actions, user suspension/restoration, role changes, and an audit log.
- **Discovery** — URL-driven search, category/technology/stage/feedback filters, sorting, feed modes, and pagination. Ranking is explicit and documented below.
- **Uploads** — signature-based file validation, image re-encoding, size limits, safe storage keys, local disk in development, S3-compatible storage in production.
- **Sample world** — clearly labelled sample users, projects, versions, comments, reports, topics, notifications, and generated local artwork.

There are no placeholder “coming soon” actions in the core flows. Buttons that change state call real APIs and persist to MongoDB. The one intentional exception is **runnable code execution**, which is rejected by validation rather than faked.

---

## Stack

Installed versions:

| Layer | Choice |
| --- | --- |
| Framework | Next.js **15.5.28** App Router |
| Language | TypeScript **5.9.3** with `strict` |
| UI | React **19.3.1**, Tailwind CSS **4.3.3**, Lucide **1.61.0**, Geist **1.8.2** |
| Database | MongoDB driver **7.7.0** |
| Validation | Zod **3.25.76** |
| Auth | Custom scrypt + hashed server-side sessions |
| Images | `sharp` **0.35.5** |
| Object storage | AWS SDK S3 client **3.1156.0** (optional) |
| Tests | Vitest **3.2.7**, `mongodb-memory-server` **11.3.0** |

Development uses a persistent embedded MongoDB from `mongodb-memory-server`, pinned to binary **8.2.6**. Production requires an external `MONGODB_URI`.

---

## Quick start

Requirements: **Node.js 22+**, npm, and enough disk space for the embedded MongoDB binary.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

`npm run dev`:

1. Loads `.env.local` and `.env` if present.
2. Uses `MONGODB_URI` when set. Otherwise starts a persistent embedded MongoDB at `.data/dev-mongo`.
3. Caches the embedded URI at `.data/dev-mongo.uri` so `npm run seed` can use the same database.
4. Seeds an **empty embedded database only**, unless `HATCH_AUTO_SEED=0`.
5. Starts Next.js on port 3000.

External databases are never seeded automatically. Run `npm run seed` explicitly against them.

### Development accounts

These two fixture accounts are created by the seed and are safe to document:

| Role | Email | Password | Username |
| --- | --- | --- | --- |
| Demo user | `demo@hatch.dev` | `hatch-demo-2026` | `demo` |
| Admin | `admin@hatch.dev` | `hatch-admin-2026` | `hatch_admin` |

The ten sample community accounts have random passwords and cannot be logged into. Every seed or reset that rebuilds content also resets the two documented fixture passwords, so these credentials remain reliable in development.

### Using an external MongoDB

```bash
# PowerShell
Copy-Item .env.example .env.local

# macOS / Linux
cp .env.example .env.local
```

Set `MONGODB_URI` (and optionally `MONGODB_DB`), then:

```bash
npm run seed
npm run dev
```

The seed refuses to run when `NODE_ENV=production`.

### Production build locally

```bash
npm run build
npm start
```

`npm start` does not start the embedded database. Set `MONGODB_URI` before running it.

Health check:

```bash
curl http://localhost:3000/api/health
```

The endpoint reports database and storage state, and returns `503` when the database is not configured or unavailable.

---

## Configuration

Copy `.env.example` to `.env.local` for local overrides. Existing process environment variables take precedence.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Production | MongoDB 6+ connection string. Optional in development because `npm run dev` starts an embedded database. |
| `MONGODB_DB` | No | Database name. Defaults to `hatch`. |
| `NEXT_PUBLIC_APP_URL` | Production | Public origin, no trailing slash. Used for absolute URLs, sitemap entries, and same-origin checks. |
| `S3_ENDPOINT` | No | S3-compatible endpoint. Enables path-style addressing when set. |
| `S3_REGION` | No | Bucket region. Defaults to `auto`. |
| `S3_BUCKET` | Production uploads | Enables S3 storage when set. |
| `S3_ACCESS_KEY_ID` | No | S3 credentials. Omit to use the runtime’s credential provider. |
| `S3_SECRET_ACCESS_KEY` | No | S3 secret for explicit credentials. |
| `S3_PUBLIC_URL` | No | Optional public/CDN base URL. If omitted, media uses five-minute signed URLs. |
| `HATCH_ALLOW_LOCAL_STORAGE` | No | Set to `1` to allow local disk uploads in production. Only appropriate on a single persistent host. |
| `HATCH_STORAGE_DIR` | No | Override the local upload directory. Defaults to `.uploads`. |
| `HATCH_AUTO_SEED` | No | Set to `0` to stop `npm run dev` from seeding an empty embedded database. |
| `HATCH_DISABLE_RATE_LIMIT` | No | Set to `1` only in automated tests. Never use in production. |
| `MONGOMS_VERSION` | No | Embedded MongoDB binary version for dev/tests. Defaults to `8.2.6`. |

Local disk storage is blocked in production unless `HATCH_ALLOW_LOCAL_STORAGE=1`. The recommended production setup is an S3-compatible bucket with private objects.

---

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development database if needed, auto-seed an empty embedded DB, and run Next.js. |
| `npm run dev:next` | Run plain `next dev`; requires `MONGODB_URI`. |
| `npm run build` | Production build. |
| `npm start` | Start the production server. Requires `MONGODB_URI`. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run test` | Vitest unit/integration tests with an embedded MongoDB. |
| `npm run check` | Lint, typecheck, and tests. |
| `npm run seed` | Create sample content if missing. Skips when the same seed version is already complete. |
| `npm run seed:reset` | Rebuild sample content, preserving fixture IDs and real accounts/projects. |
| `npm run cleanup:uploads` | Dry-run removal of old, unattached uploads. |
| `npm run cleanup:uploads -- --apply` | Actually remove eligible uploads. |
| `npm run cleanup:uploads -- --days=7` | Change the age cutoff. Default is 24 days. |

`cleanup:uploads` keeps assets referenced by current projects, published version snapshots, and profile avatars. Sample assets are never deleted. Local keys are validated before any file operation.

---

## Routes

### Public

| Route | Purpose |
| --- | --- |
| `/` | Home feed with editorial highlights and discovery entry points. |
| `/explore` | URL-driven search, filters, sorting, feed modes, and pagination. |
| `/topics` | Topic index. |
| `/topics/[slug]` | Topic detail and filtered projects. |
| `/project/[slug]` | Current project, hosted/visual preview, feedback, and iteration history. |
| `/u/[username]` | Public profile, projects, and follow action. |
| `/about` | Product principles, ranking explanation, safety model, and stack. |
| `/login`, `/signup` | Authentication. |
| `/samples/relay-demo.html` | Local sample demo served by HATCH. |

### Authenticated

| Route | Purpose |
| --- | --- |
| `/studio` | Your projects, drafts, and studio actions. |
| `/submit` | Create a project. |
| `/studio/[id]/edit` | Edit current project state and media. |
| `/studio/[id]/iterate` | Publish an immutable iteration and link feedback. |
| `/saved` | Bookmarked projects. |
| `/notifications` | Notifications with read state. |
| `/settings` | Profile, avatar, links, skills, interests, visibility, and password. |

### Admin

| Route | Purpose |
| --- | --- |
| `/admin` | Moderation overview. |
| `/admin/reports` | Report queue and actions. |
| `/admin/projects` | Project moderation. |
| `/admin/users` | User suspension, restoration, and role changes. |

### API

All API routes live under `/api`. They use JSON except for uploads, which use multipart form data.

```text
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/me
PATCH  /api/me
POST   /api/me/password
GET    /api/health

GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PATCH  /api/projects/:id
DELETE /api/projects/:id
GET    /api/projects/:id/versions

GET    /api/comments
POST   /api/comments
PATCH  /api/comments/:id
DELETE /api/comments/:id
POST   /api/comments/:id/helpful
POST   /api/comments/:id/resolve

POST   /api/votes
DELETE /api/votes
POST   /api/bookmarks
DELETE /api/bookmarks
POST   /api/follows
DELETE /api/follows
GET    /api/notifications
PATCH  /api/notifications/:id

GET    /api/search
POST   /api/reports
POST   /api/uploads
DELETE /api/uploads/:id
GET    /api/media/:id

PATCH  /api/admin/reports/:id
PATCH  /api/admin/projects/:id
PATCH  /api/admin/users/:id
```

Success responses are shaped as `{ "data": ... }`. Errors are shaped as:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields need attention.",
    "fields": { "title": "Give your project a name (3+ characters)." }
  }
}
```

State-changing requests require a same-origin browser request and JSON content type (except multipart uploads). Authentication and authorization are checked on the server, not hidden in the UI.

---

## How the core loop works

### Stages and visibility

Projects have a stage (`idea`, `prototype`, `wip`, `beta`, `shipped`, `archived`), a status (`draft`, `published`, `archived`, `deleted`), and visibility (`public`, `unlisted`). A stage describes where the work is, not how much attention it deserves.

### Immutable iterations

The project document holds the current state. `project_versions` holds immutable snapshots.

When a builder publishes an iteration:

- The current title, tagline, description, stage, category, technologies, media, links, and preview settings are copied into a new version document.
- `versionNumber` increases and `currentVersionId` points at the new snapshot.
- The builder can link feedback that the iteration addresses.
- The version label must be unique per project.
- Later edits to the current project do **not** rewrite earlier snapshots.
- Media referenced only by a published snapshot remains readable wherever the project is readable, even if the asset is detached from the current state.

### Feedback

Comments support one level of replies (a reply to a reply attaches to the root thread). Builders can mark feedback helpful and resolved, and link resolved feedback to an iteration. Helpful/resolved actions generate notifications for the author.

### Notifications

Notification types include comments, replies, mentions, helpful marks, resolved feedback, follows, milestones, and moderation actions. Read state is persisted per recipient.

---

## Discovery and ranking

Discovery is transparent. There is no hidden quality score and no machine-learning ranking. The weights live in [`src/lib/rank.ts`](src/lib/rank.ts) and are shown on `/about`.

The score is:

```text
score =
  1.80 × freshness
+ 0.90 × ln(1 + max(0, voteScore))
+ 1.15 × ln(1 + commentCount)
+ 0.55 × ln(1 + bookmarkCount)
+ 0.85 × ln(1 + helpfulCount)
+ 0.50 × ln(1 + resolvedCount)
+ 1.25 × ln(1 + recentVotes)
+ discovery / interest / follow boosts
```

- **Freshness** decays with a **42-hour half-life** and is weighted `1.8`.
- **Engagement** uses `ln(1 + x)`, so 10× the votes does not produce 10× the score. Negative vote scores are not rewarded.
- **Recent votes** are counted separately with a `1.25` weight.
- **Discovery boost** adds `0.7` for projects up to **7 days** old with a vote score below **5**.
- **Interest boost** adds `0.7` per matching technology, capped at `2.1`.
- **Follow boost** adds `1.1` for projects from people the viewer follows.
- **Creator diversity** limits a creator to **2** projects in the primary part of a page; overflow is appended, so nothing disappears.

Feed modes are `for-you`, `fresh`, `trending`, `feedback`, `shipped`, and `following`. Sorts are `relevance`, `fresh`, `trending`, `updated`, and `top`. Search uses MongoDB’s text index with title, tagline, technologies, description, and category weights. Filters, sort, page, and view mode are all URL-driven, so results can be shared and bookmarked.

---

## Security model

### Passwords and sessions

- Passwords are hashed with **scrypt** using `N=32768`, `r=8`, `p=1`, a 16-byte random salt, and a 64-byte key.
- Password input is NFKC-normalized; verification uses `timingSafeEqual`.
- Passwords are never stored or logged in plaintext.
- Sessions use a 32-byte random token. Only the SHA-256 hash of the token is stored in MongoDB.
- The cookie is `hatch_session`: `httpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production. Sessions last 30 days.
- Changing a password revokes every other session and keeps the current one.
- Logout deletes the session record and clears the cookie.
- Unknown login identifiers still perform a password hash to reduce timing differences.

### Request protection

- State-changing API requests perform an origin check; cross-site requests are rejected.
- JSON endpoints require `application/json`.
- Zod validates write payloads and documented API query parameters.
- Authorization is server-side: ownership, admin role, account status, and visibility are re-checked in services.
- Self-voting is rejected.
- Fixed-window rate limits protect signup, login, password changes, settings, uploads, and search. Limits are conservative but **in-process only**; multi-instance deployments should use Redis or a platform rate limiter.
- Security headers include a strict CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and COOP. Production CSP does not allow `eval`.
- The app itself cannot be framed (`frame-ancestors 'none'`).

### Data access

- Drafts and private profiles are hidden from other users.
- Hidden or archived projects are excluded from public feeds and public detail views.
- Media access is checked per asset: public project media and published snapshots are readable; unattached media is owner/admin-only.
- The admin area returns 404 to non-admin users rather than revealing its contents.

### Account scope

The implementation includes signup, login, logout, password change, suspension, and role changes. It does **not** include email verification, password-reset email delivery, OAuth, or MFA. Those are deployment decisions, not hidden features.

---

## Uploads and media

Uploads are processed on the server before storage:

1. The declared MIME type is normalized.
2. The file signature is detected from the bytes: JPEG, PNG, GIF, WebP, MP4, or WebM.
3. A mismatch between declared and detected type is rejected.
4. Limits are enforced: **10 MB** images, **12 MB** GIFs, **25 MB** videos.
5. Still images are rotated, resized to fit within 2400×2400, and re-encoded as WebP with `sharp`.
6. GIFs are validated with `sharp` metadata and kept as GIFs. Videos are signature-checked but not transcoded.
7. Storage keys are random UUIDs under `assets/YYYY/MM/`; local paths are checked for traversal.
8. Local files are written with mode `0600`.
9. The asset document records owner, type, dimensions, size, and storage driver.

Storage selection:

- Development defaults to local disk under `.uploads`.
- Production uses S3-compatible storage when `S3_BUCKET` is set.
- S3 objects use `AES256` server-side encryption and private cache headers.
- Without `S3_PUBLIC_URL`, media is delivered through five-minute signed URLs.
- Local uploads in production are blocked unless `HATCH_ALLOW_LOCAL_STORAGE=1`.

Uploaded files are never executed. Media is served with `Content-Disposition: inline`, `nosniff`, and a restrictive sandbox CSP for local files.

---

## Hosted demos and runnable projects

HATCH supports three preview types:

- **Visual** — cover image, screenshots, or motion preview.
- **Hosted** — an external deployed URL, optionally embedded.
- **Runnable** — intentionally **not enabled** on this deployment.

Hosted demos:

- Load only after the viewer clicks **Load demo**.
- Render in an iframe with `sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"`.
- Do **not** include `allow-same-origin`, so embedded content cannot access HATCH’s origin or cookies.
- Have a **9-second** load timeout and an explicit failure state.
- Always show an **Open externally** link, including when the frame fails.
- Explain that third-party hosts may block framing.
- Use `referrerPolicy="no-referrer"`.

The local sample demo at `/samples/relay-demo.html` is served by HATCH and is explicitly labelled as a local sample. CSP allows `'self'` frames for it; external demos are allowed over HTTPS.

Runnable previews are rejected by validation with an honest message. There is no code-execution sandbox, no fake terminal, and no pretence that uploaded code is being run.

---

## Seed data

The seed is a standalone Node script in [`scripts/seed.mjs`](scripts/seed.mjs). It never runs in production.

Current sample world:

- **10** sample users plus the two documented fixtures
- **12** sample projects: **10 published**, **1 draft**, **1 archived/unlisted**
- **22** immutable versions
- **29** comments
- **4** reports
- **9** topics
- **92** notifications
- Seeded follows, votes, bookmarks, helpful marks, resolved feedback, and moderation audit entries
- **48** generated SVG sample assets under `public/samples/`

Every sample user, project, version, comment, asset, topic, notification, follow, vote, bookmark, report, and audit action is labelled (`isSample: true` or `seed: true`). The UI shows a **Sample** label on sample projects.

### Seed lifecycle

- `npm run seed` checks `seed_meta` (`_id: "sample-content"`, `version: 1`). If the same version is complete, it skips.
- `npm run seed:reset` rebuilds the sample world even when the marker exists.
- Fixture accounts (`demo@hatch.dev`, `admin@hatch.dev`) keep their `_id`s across resets, and their documented passwords are reset.
- Real accounts and real projects are left alone.
- Sample content is recreated with new IDs. As a consequence, **real interactions that point at sample projects or sample users are removed during a reset** (for example, a comment you left on a sample project). This is intentional: the old target IDs no longer exist.
- The seed also removes sample-linked reports and the moderation audit actions that target those reports, so resets do not leave orphaned audit entries.
- Sample assets use direct `url` values under `/samples/`, not storage keys; they are never deleted by upload cleanup.
- Sample community accounts have random passwords and cannot be used to log in.
- The seed refuses to run with `NODE_ENV=production`.

The seed is deliberately explicit rather than clever. It does not generate fake users at runtime, and it does not pretend sample content is real community activity.

---

## Project layout

```text
src/
  app/                 App Router pages, layouts, API routes, metadata
  components/          UI primitives, forms, project cards, hosted demo, admin controls
  lib/                 auth, db, validation, ranking, storage, rate limits, constants
  server/              domain services: projects, comments, votes, bookmarks,
                       follows, notifications, moderation, users, search
scripts/
  dev.mjs              embedded Mongo + Next dev lifecycle
  seed.mjs             sample world and fixture accounts
  sample-data.mjs      sample users, projects, versions, comments, reports
  sample-art.mjs       generated SVG artwork and local demo HTML
  cleanup-uploads.mjs  orphaned upload cleanup
tests/
  hatch.test.ts        security, validation, ranking, password change, lifecycle
public/
  samples/             generated sample artwork and relay demo
```

Key implementation files:

- [`src/server/projects.ts`](src/server/projects.ts) — feed, project CRUD, iteration snapshots, studio.
- [`src/server/comments.ts`](src/server/comments.ts) — threads, helpful/resolved, linked feedback.
- [`src/server/moderation.ts`](src/server/moderation.ts) — reports, queues, moderation actions.
- [`src/lib/storage.ts`](src/lib/storage.ts) — upload validation, local/S3 storage, media access.
- [`src/lib/rank.ts`](src/lib/rank.ts) — transparent ranking weights and creator diversity.
- [`src/lib/db.ts`](src/lib/db.ts) — connection lifecycle and index creation.

Indexes are created lazily on first database access. They include unique indexes for user email/username, project slug, per-project version labels, votes, bookmarks, follows, session token hashes, and topic slugs; feed/search indexes for status, visibility, category, technology, stage, feedback, votes, updates, and MongoDB text search; and TTL expiry for sessions.

---

## Verification results

These are actual results from the final verification pass, not projections.

### Commands

| Command | Result |
| --- | --- |
| `npm run lint` | **Pass** — 0 errors, 0 warnings |
| `npm run typecheck` | **Pass** — clean |
| `npm run test` | **Pass** — 7 tests in 1 file |
| `npm run build` | **Pass** — compiled successfully; 21 page entries generated; all app/API routes built |
| `npm run seed` (after reset) | **Pass** — correctly skipped because seed version 1 was complete |
| `npm run cleanup:uploads` | **Pass** — dry run listed exactly 1 synthetic unattached old asset and kept referenced/sample assets |

### Seed verification

A 58-check database audit passed:

- Seed marker counts match actual documents.
- Fixture IDs, usernames, roles, and documented passwords survive a reset.
- Sample labels are present on all sample content.
- Project status/visibility mix is correct.
- All sample assets resolve to files under `public/samples/` and have no storage keys.
- All foreign references resolve (owners, projects, versions, comments, parents, reports, notifications, follows, votes, bookmarks, assets).
- Current version IDs, version numbers, and linked feedback are consistent.
- Every project and user denormalised counter matches the underlying documents.
- Sessions belong only to the fixture accounts.
- Expected unique/feed/search/TTL indexes exist.
- The documented demo and admin logins work after reset.
- Sample accounts cannot log in with a shared password.

### Auth flow verification

A 12-check HTTP flow passed:

- Signup creates an authenticated session.
- Duplicate signup is rejected.
- Wrong current password and password reuse are rejected.
- Password change succeeds.
- The current session survives; other sessions are revoked.
- The old password stops working; the new password works.
- Logout clears the cookie and the revoked token cannot be replayed.

### HTTP and route checks

A final authenticated/admin smoke pass completed **34/34 checks**. Server-rendered route and API checks covered:

- Public pages, project detail, profiles, topics, explore, login, signup, about, sitemap, robots, and the local sample demo.
- Protected pages redirect to `/login?next=...` when signed out. In Next.js development this is delivered as an HTTP `200` with a meta refresh and `NEXT_REDIRECT` digest; production emits a `3xx`.
- Admin pages return `200` for an admin session. Non-admins receive no admin content; in development the not-found state is rendered with HTTP `200` (`NEXT_HTTP_ERROR_FALLBACK;404`), while production emits a `404`.
- Feed, search, project versions, notifications, bookmarks, and `/api/me`.
- Vote rules (including self-vote rejection), bookmarking, comment creation, reporting, report dismissal, and non-admin admin-action rejection.
- Upload validation (valid PNG converted to WebP; spoofed PNG signature rejected), owner-only media access, and deletion.
- Media error handling returns a clean `404`/`500` response instead of an unhandled exception.

### Not verified

- **S3 storage** — no credentials were available in this environment. The local storage path and cleanup logic were tested; S3 object upload, signed URLs, and deletion were not exercised against a real bucket.
- **Visual/browser pass** — no browser automation tool was available. Verification used server-rendered HTML, HTTP status/API checks, and the production build. There was no automated screenshot diff or cross-browser accessibility pass.
- **Runnable code execution** — intentionally unavailable. Validation rejects it.

---

## Known limitations

- **S3 is unverified** without credentials; treat the S3 path as implemented but untested in this environment.
- **Rate limiting is per Node process.** Use Redis or the hosting platform’s limiter for multi-instance deployments.
- **No email delivery.** There is no email verification, password reset, or notification email.
- **No OAuth/MFA.** Authentication is email/username + password.
- **No runnable sandbox.** The app does not execute uploaded or user-submitted code.
- **Videos are not transcoded.** MP4/WebM files are signature-checked and size-limited, but served as uploaded.
- **GIFs are validated but not re-encoded.** Still images are converted to WebP.
- **Moderation is intentionally basic.** There is no appeals workflow or automated content classification.
- **Sample content is for development.** Never seed a production database.
- **Search is MongoDB text search.** It is transparent and dependency-free, not semantic search.

---

## Deployment notes

1. Provision MongoDB 6+ and set `MONGODB_URI` and `MONGODB_DB`.
2. Set `NEXT_PUBLIC_APP_URL` to the public HTTPS origin, without a trailing slash.
3. Configure an S3-compatible bucket (`S3_BUCKET`, region, endpoint, credentials). Keep objects private unless you intentionally use `S3_PUBLIC_URL`.
4. Run `npm run build` and start with `npm start` (or your platform’s Next.js runtime).
5. Do **not** run `npm run seed` or `npm run seed:reset` in production. The seed refuses `NODE_ENV=production`, but the operational rule matters too.
6. Verify `/api/health` reports `database: "connected"` and the expected storage driver.
7. Ensure the host can persist uploads if you deliberately enable local storage with `HATCH_ALLOW_LOCAL_STORAGE=1`.
8. Use a platform or Redis-backed rate limiter if you run more than one Node instance.
9. Put the app behind HTTPS so the `Secure` session cookie is enforced.

The app is designed to fail honestly: missing database configuration returns `503` with a clear message, missing storage returns `503`, blocked hosted demos show a fallback, and runnable previews are rejected rather than simulated.
