# KnowledgeStream AI Phase 1 — Performance Stability & Regression Baseline

This document defines the permanent performance budgets, root-cause fixes, regression suites, and production database index rollout requirements for KnowledgeStream AI (Phase 1 on `main`).

## Quick Commands

Run from `KSAI_FINAL_main`:

```bash
# Build first (sets production bundles measured by fast budget check)
DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" npx prisma generate --schema=prisma/schema.postgresql.prisma
npm run build
npx prisma generate --schema=prisma/schema.prisma

# Set isolated local dev test credentials before authenticated warm/endurance benchmarks:
# export KSAI_BENCH_STUDENT_EMAIL=... KSAI_BENCH_STUDENT_PASSWORD=... KSAI_BENCH_ADMIN_EMAIL=... KSAI_BENCH_ADMIN_PASSWORD=...
# Fast regression gate: unit/cache/privacy tests, bundle budgets, 5x cold production checks, 5x warm student/admin checks
npm run test:performance

# Synthetic SQLite scalability benchmark (100 / 1,000 / 10,000 students, unindexed vs indexed)
npm run test:performance:scalability

# 60-minute continuous endurance benchmark (>= 500 transitions, memory/DOM/listener leak checks)
npm run test:performance:endurance
```

## Implemented Stability & Scalability Fixes

1. **Terminal & Editor Leak Elimination**:
   - [src/components/editor/terminal/XTermInstance.tsx](../src/components/editor/terminal/XTermInstance.tsx): Track `cancelled` across dynamic `import("xterm")`, remove `window` `resize` listeners, and call `terminal.dispose()` on unmount.
   - [src/components/editor/MonacoEditor.tsx](../src/components/editor/MonacoEditor.tsx): Clear debounce timers, cancel speech synthesis, and dispose the Monaco editor instance on unmount.
2. **Timer & Bounded UI State Fixes**:
   - [src/app/dashboard/page.tsx](../src/app/dashboard/page.tsx): Track manual carousel resume timers in refs, clear on unmount, and skip autoplay ticks when `document.hidden === true`.
   - [src/components/dashboard/RightAIPanel.tsx](../src/components/dashboard/RightAIPanel.tsx): Bound AI mentor message history in state to the most recent 60 messages.
   - [src/lib/razorpay-checkout.ts](../src/lib/razorpay-checkout.ts): Use `{ once: true }` script listeners to prevent accumulation across payment attempts.
3. **Cache Bounds, Collision Fix & Cross-Tab Auth Isolation**:
   - [src/lib/curriculum-cache.ts](../src/lib/curriculum-cache.ts): Enforce `MAX_CACHE_ENTRIES = 100` with expired cleanup and FIFO eviction.
   - [src/app/api/dashboard/route.ts](../src/app/api/dashboard/route.ts): Split shared `"public_courses_catalog"` key into `"public_courses_catalog_summary"` (`Course` metadata only) and narrowed DB `select` clauses.
   - [src/lib/app-client-store.ts](../src/lib/app-client-store.ts): Enforce `MAX_USER_MAP_ENTRIES = 8` on per-user maps and add `BroadcastChannel("ksai_auth_sync")` + `localStorage` fallback so logout/account switching invalidates sibling open tabs immediately.
4. **Database Scalability (100 -> 10,000+ Students)**:
   - [src/lib/leaderboard-service.ts](../src/lib/leaderboard-service.ts): Query `chapterProgress` and bounded 365-day `activityLog` rows strictly for the top `limit` + requesting user instead of all users (`O(limit)` vs `O(N)`).
   - [src/lib/admin/subscription-admin-service.ts](../src/lib/admin/subscription-admin-service.ts): Defer `paymentOrder` and `chapterProgress` hydration until after 20-row pagination (`O(pageSize)`).
   - [src/lib/financial-service.ts](../src/lib/financial-service.ts): Remove unused joins and coalesce overview calculations with a 5s TTL cache (`MAX = 12`).
   - [src/lib/admin/admin-service.ts](../src/lib/admin/admin-service.ts): Replace `O(Users * Colleges)` array scans with `Map` lookups.
   - [prisma/schema.prisma](../prisma/schema.prisma) & [prisma/schema.postgresql.prisma](../prisma/schema.postgresql.prisma): Add composite indexes for user roles/activity, completions, enrollments, activity logs, and notifications.

## Privacy-Preserving Real User Monitoring (RUM)

- Client metrics ([src/lib/perf-monitor.ts](../src/lib/perf-monitor.ts)): Measures Core Web Vitals (`LCP`, `INP`, `CLS`), route transition timings, and client error counts, anonymized via [src/lib/perf-route.ts](../src/lib/perf-route.ts) (`sanitizePerfRoute()`, which strips tokens/IDs/query strings/emails) and flushed via `navigator.sendBeacon` into [src/app/api/telemetry/perf/route.ts](../src/app/api/telemetry/perf/route.ts).
- `/leaderboard` deduplication fix: [src/app/leaderboard/page.tsx](../src/app/leaderboard/page.tsx) and [src/lib/app-client-store.ts](../src/lib/app-client-store.ts) coalesce `GET /api/colleges` (`getCachedColleges`) and user-scoped `GET /api/leaderboard` (`getCachedLeaderboard`) and stabilize React effect dependencies to eliminate duplicate API bursts.
- Zero PII collected; server ring buffer capped at `MAX_ROUTE_STATS = 50` aggregated routes; `POST` enforces an `8,192`-byte payload cap (`413`), per-IP sliding-window rate limit (`60 req/60s`, `429`), finite numeric validation, and batch cap (`20` samples); `GET /api/telemetry/perf` requires admin session authentication.

## Budgets & Measured Results

Budgets are enforced in [tests/performance/perf-budgets.config.json](../tests/performance/perf-budgets.config.json).

### 1. Bundle & Production Cold Load (`next start`, 5x)
- `.next/static` total: `19,462,395` bytes (`budget <= 20,500,000`); `public/logo.png`: `54,413` bytes (`<= 75,000`).
- Largest dynamic vendor chunk: `.next/static/chunks/3v33cyn9mxbuf.js` (`6,665,096` bytes, Monaco/Three/XTerm/PDF — excluded from initial `/`).
- Cold `/`: `609ms` first visual median (`800ms` p95), `1194ms` usable median (`1338ms` p95), `613 KB` transferred, `0` API requests, `0` HTTP 500s.

### 2. Warm Screen Transitions (Isolated Local Dev, 5x–10x)
- Student routes: `/dashboard` `208ms`, `/courses` `163ms`, `/courses/catalog` `190ms`, `/quiz-generator` `127ms`, `/certificates` `138ms`, `/leaderboard` `162ms` (down from `391ms` with 2 duplicate requests), `/settings` `137ms` usable medians (`0` duplicates, `0` hard reloads).
- Admin routes: `/admin` `494ms`, `/admin/users` `490ms`, `/admin/colleges` `467ms`, `/admin/courses` `455ms`, `/admin/subscriptions` `460ms` usable medians (`0` duplicates, `0` hard reloads).

### 3. Synthetic SQLite Scalability (100 / 1,000 / 10,000 Students)
- 100 (`121` total users): `leaderboardMs 5/9`, `dashboardMs 5/12`, `subscriptionsPageMs 3/2`, `collegesListMs 2/1` (unindexed/indexed).
- 1,000 (`1,021` total users): `leaderboardMs 10/36`, `dashboardMs 4/9`, `subscriptionsPageMs 5/5`, `collegesListMs 5/5`.
- 10,000 (`10,021` total users): `leaderboardMs 77/86`, `dashboardMs 7/19`, `subscriptionsPageMs 25/36`, `collegesListMs 42/45` (`SCALABILITY_100_1K_10K_PASSED=true`).
- **Index Evaluation Note**: SQLite warm-page timings above did not demonstrate a consistent benefit from the proposed composite indexes. [prisma/performance_indexes.sql](../prisma/performance_indexes.sql) is therefore retained as an unapplied proposal pending separate PostgreSQL `EXPLAIN ANALYZE` query-plan validation.

### 4. 60-Minute Continuous Endurance (`3,438` Transitions / `275` Cycles)
- Duration: `60.02 min` | Transitions: `3,438` | HTTP 500s: `0` | Console/Page Errors: `0`.
- Post-GC JS Heap: `16.55 MB` (`0m`) -> `17.03 MB` (`60m`, `+0.48 MB` net growth); DOM elements stabilized at `1121`; CDP listeners `2033` -> `1994`.
- Transition median across start/mid/end thirds: `237ms` -> `238ms` -> `189ms` usable (`209ms` visual / `223ms` usable overall).

## Production PostgreSQL Index Deployment & Region Alignment Notes

- **Database Index Proposal**: Do **not** push schema changes directly against production without a planned index rollout. Apply [prisma/performance_indexes.sql](../prisma/performance_indexes.sql) manually using `CREATE INDEX CONCURRENTLY IF NOT EXISTS ...` during a low-traffic window so production tables remain lock-free.
- **Function Region & Public Catalog Caching**:
  - [vercel.json](../vercel.json) configures `"regions": ["sin1"]` (supported single-region setting on Vercel Hobby) to co-locate serverless functions with Neon PostgreSQL (`AWS Asia Pacific 1 (Singapore)`). Super-Admin-gated [src/app/api/admin/health/route.ts](../src/app/api/admin/health/route.ts) reports sanitized DB hostname, region, pooling, SSL status, and `VERCEL_REGION` (`Cache-Control: private, no-store`, zero credentials exposed).
  - `/api/courses` serves strictly public non-personalized catalog metadata with a `15s` per-instance memory TTL (`getCachedCurriculum(..., 15000)`) and `Cache-Control: public, s-maxage=30, stale-while-revalidate=15`, establishing a strict mathematical worst-case combined staleness bound of `<= 60s` (`15s` memory + `30s` CDN + `15s` SWR) across edge PoPs and serverless instances, while [src/app/api/admin/courses/route.ts](../src/app/api/admin/courses/route.ts) immediately clears the originating instance's in-process memory caches (`invalidateCurriculumCache`). Private endpoints (`/api/courses/my-courses`, `/api/auth/me`, `/api/dashboard`) preserve `private, no-store` / session authorization.
  - CI enforces Node.js `22` LTS so global `WebSocket` is natively available for headless Chrome CDP checks.
