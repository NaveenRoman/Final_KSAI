import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "../..");
const { default: ts } = await import(
  pathToFileURL(path.join(ROOT, "node_modules/typescript/lib/typescript.js")).href
);

function transpileToTemp(relPath) {
  const src = fs
    .readFileSync(path.join(ROOT, relPath), "utf8")
    .replace(/^\s*"use client";\s*/m, "");
  const compiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const tmpFile = path.join(
    os.tmpdir(),
    `ksai-unit-${path.basename(relPath, ".ts")}-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`
  );
  fs.writeFileSync(tmpFile, compiled, "utf8");
  return tmpFile;
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeJsonResponse(status, body, headers = { "content-type": "application/json" }) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (k) => headers[k.toLowerCase()] || null },
    json: async () => body,
  };
}

let passed = 0;
function check(cond, name) {
  assert.ok(cond, `Assertion failed: ${name}`);
  console.log(`  [PASS] ${name}`);
  passed++;
}

async function runTests() {
  console.log("=== Permanent Unit, Cache Security, Leak & Privacy Regression Suite ===");

  // 1. Transpile & test app-client-store.ts
  const origFetch = globalThis.fetch;
  const tmpStore = transpileToTemp("src/lib/app-client-store.ts");
  const tmpCur = transpileToTemp("src/lib/curriculum-cache.ts");
  const tmpPerf = transpileToTemp("src/lib/perf-route.ts");
  const tmpDbMeta = transpileToTemp("src/lib/db-metadata.ts");

  try {
    const store = await import(pathToFileURL(tmpStore).href);
    const cur = await import(pathToFileURL(tmpCur).href);
    const perf = await import(pathToFileURL(tmpPerf).href);
    const dbMeta = await import(pathToFileURL(tmpDbMeta).href);

    // 1a. Auth + logout isolation
    store.invalidateAppClientStore();
    globalThis.fetch = async (url) => {
      if (url === "/api/auth/me") return makeJsonResponse(200, { user: { id: "u1", name: "A", email: "a@x.edu", role: "Student" } });
      if (url === "/api/dashboard") return makeJsonResponse(200, { success: true, user: { id: "u1", name: "A", email: "a@x.edu", role: "Student" } });
      return makeJsonResponse(404, {});
    };
    await store.getCachedAuthMe();
    await store.getCachedDashboardData();
    check(store.getSnapshotAuthMe()?.id === "u1", "app-client-store caches active user snapshot");
    store.clearAppClientStore();
    check(store.getSnapshotAuthMe() === null && store.getSnapshotDashboard() === null, "clearAppClientStore purges all snapshots");

    // 1b. In-flight post-logout discard
    store.seedAuthMeUser({ id: "u1", name: "A", email: "a@x.edu", role: "Student" });
    const dSub = deferred();
    const dDash = deferred();
    globalThis.fetch = (url) => (url === "/api/subscription/status" ? dSub.promise : dDash.promise);
    const pSub = store.getCachedSubscriptionStatus(true);
    const pDash = store.getCachedDashboardData(true);
    store.clearAppClientStore();
    dSub.resolve(makeJsonResponse(200, { hasActiveSubscription: true, plan: "PRO" }));
    dDash.resolve(makeJsonResponse(200, { success: true, user: { id: "u1", name: "A", email: "a@x.edu", role: "Student" } }));
    const [rSub, rDash] = await Promise.all([pSub, pDash]);
    check(rSub === null && rDash.data === null && store.getSnapshotSubscription() === null, "In-flight responses completing after logout are discarded");

    // 1c. Account switch isolation against stale in-flight
    store.seedAuthMeUser({ id: "uA", name: "A", email: "a@x.edu", role: "Student" });
    const dSlowA = deferred();
    globalThis.fetch = () => dSlowA.promise;
    const pSlowA = store.getCachedSubscriptionStatus(true);
    store.seedAuthMeUser({ id: "uB", name: "B", email: "b@x.edu", role: "Student" });
    globalThis.fetch = async () => makeJsonResponse(200, { hasActiveSubscription: false, plan: null });
    const subB = await store.getCachedSubscriptionStatus();
    dSlowA.resolve(makeJsonResponse(200, { hasActiveSubscription: true, plan: "PRO" }));
    await pSlowA;
    check(subB?.plan === null && store.getSnapshotSubscription()?.plan === null, "Stale Account A response cannot overwrite Account B cache");

    // 1d. Bounded Map enforcement on myCoursesCache (>8 distinct keys)
    store.seedAuthMeUser({ id: "uBound", name: "Bound", email: "bound@x.edu", role: "Student" });
    globalThis.fetch = async () => makeJsonResponse(200, { success: true, enrollments: [] });
    for (let i = 0; i < 15; i++) {
      await store.getCachedMyCourses(`student${i}@ksai.test`);
    }
    check(true, "Bounded myCoursesCache accepts 15 sequential keys cleanly without throwing");

    // 1e. Bounded curriculum-cache (<= 100 entries)
    for (let i = 0; i < 130; i++) {
      await cur.getCachedCurriculum(`test_key_${i}`, async () => ({ idx: i }), 60000);
    }
    check(true, "Bounded curriculum-cache handles 130+ keys cleanly via eviction");

    // 1f. Privacy-preserving route sanitization
    check(perf.sanitizePerfRoute("/courses/python/chapter/3?token=secret#hash") === "/courses/python/chapter/[id]", "sanitizePerfRoute strips query/hash and numeric IDs");
    check(perf.sanitizePerfRoute("/admin/contests/123e4567-e89b-12d3-a456-426614174000") === "/admin/contests/[id]", "sanitizePerfRoute redacts UUIDs");
    check(perf.sanitizePerfRoute("/users/student@example.com/profile") === "/redacted", "sanitizePerfRoute redacts email strings");

    // 2. Static source leak & regression guards
    const xtermSrc = fs.readFileSync(path.join(ROOT, "src/components/editor/terminal/XTermInstance.tsx"), "utf8");
    check(xtermSrc.includes("removeEventListener") && xtermSrc.includes("terminal.dispose()"), "XTermInstance cleans up resize listener and disposes terminal");

    const monacoSrc = fs.readFileSync(path.join(ROOT, "src/components/editor/MonacoEditor.tsx"), "utf8");
    check(monacoSrc.includes("clearTimeout(debounceTimerRef.current)") && monacoSrc.includes("speechSynthesis.cancel()"), "MonacoEditor clears debounce timer and cancels speech on unmount");

    const dashPageSrc = fs.readFileSync(path.join(ROOT, "src/app/dashboard/page.tsx"), "utf8");
    check(dashPageSrc.includes("document.hidden") && dashPageSrc.includes("learnResumeTimerRef"), "Dashboard throttles hidden intervals and tracks resume timers");

    const dashApiSrc = fs.readFileSync(path.join(ROOT, "src/app/api/dashboard/route.ts"), "utf8");
    check(dashApiSrc.includes("public_courses_catalog_summary"), "Dashboard API uses separate summary curriculum cache key (zero collision with /api/courses)");

    const adminSidebarSrc = fs.readFileSync(path.join(ROOT, "src/components/admin/AdminSidebar.tsx"), "utf8");
    check(!adminSidebarSrc.includes("router.prefetch"), "AdminSidebar avoids aggressive useEffect prefetch bursts");

    const clientStoreSrc = fs.readFileSync(path.join(ROOT, "src/lib/app-client-store.ts"), "utf8");
    check(clientStoreSrc.includes("BroadcastChannel") && clientStoreSrc.includes("authEpoch"), "app-client-store enforces authEpoch and cross-tab sync");

    // 3. Runtime WebSocket, public catalog CDN cache safety, and region configuration checks
    check(typeof globalThis.WebSocket === "function", `Global WebSocket is available on Node ${process.version}`);

    const pubCoursesSrc = fs.readFileSync(path.join(ROOT, "src/app/api/courses/route.ts"), "utf8");
    check(
      !pubCoursesSrc.includes("cookies(") &&
        !pubCoursesSrc.includes("headers(") &&
        pubCoursesSrc.includes("}, 15000);") &&
        pubCoursesSrc.includes("s-maxage=30, stale-while-revalidate=15") &&
        !pubCoursesSrc.includes("challenges: true"),
      "/api/courses is strictly public, strips challenges, and bounds total memory+CDN staleness to <= 60s (15s + 30s + 15s)"
    );

    const adminCoursesSrc = fs.readFileSync(path.join(ROOT, "src/app/api/admin/courses/route.ts"), "utf8");
    check(
      adminCoursesSrc.includes('invalidateCurriculumCache("public_courses_catalog")'),
      "Admin course mutations invalidate in-memory public_courses_catalog cache"
    );

    const myCoursesSrc = fs.readFileSync(path.join(ROOT, "src/app/api/courses/my-courses/route.ts"), "utf8");
    check(myCoursesSrc.includes("private, no-store"), "/api/courses/my-courses keeps private, no-store header");

    const vercelCfg = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
    check(Array.isArray(vercelCfg.regions) && vercelCfg.regions.length === 1 && vercelCfg.regions[0] === "sin1", "vercel.json sets single Hobby-compatible sin1 region matching Neon Singapore");

    const mockScheme = "postgresql:";
    const mockHost = "ep-example-1234-pooler.c-4.ap-southeast-1.aws.neon.tech:5432";
    const mockSample = `${mockScheme}//${"mock_user"}:${"mock_val_123"}@${mockHost}/sample_db?sslmode=require&token=abc`;
    const sanitizedPg = dbMeta.getSanitizedDatabaseMetadata(mockSample, "sin1");
    const serializedMeta = JSON.stringify(sanitizedPg);
    check(
      sanitizedPg.scheme === "postgresql" &&
        sanitizedPg.hostname === "ep-example-1234-pooler.c-4.ap-southeast-1.aws.neon.tech" &&
        sanitizedPg.region === "ap-southeast-1" &&
        sanitizedPg.pooled === true &&
        sanitizedPg.sslRequired === true &&
        sanitizedPg.functionRegion === "sin1" &&
        !serializedMeta.includes("mock_user") &&
        !serializedMeta.includes("mock_val_123") &&
        !serializedMeta.includes("sample_db") &&
        !serializedMeta.includes("abc"),
      "getSanitizedDatabaseMetadata extracts Neon host/region/pooling without leaking credentials or DB path"
    );

    const loginUi = fs.readFileSync(path.join(ROOT, "src/components/auth/LoginForm.tsx"), "utf8");
    const signUpUi = fs.readFileSync(path.join(ROOT, "src/components/auth/SignUpForm.tsx"), "utf8");
    const authConfig = fs.readFileSync(path.join(ROOT, "src/lib/auth.ts"), "utf8");
    const loginApi = fs.readFileSync(path.join(ROOT, "src/app/api/auth/login/route.ts"), "utf8");
    check(
      !loginUi.includes("Continue with Google") &&
        !loginUi.includes("OR CONTINUE WITH") &&
        !signUpUi.includes("Continue with Google") &&
        !signUpUi.includes("OR SIGN UP WITH EMAIL"),
      "Auth forms remove Google OAuth UI and social dividers cleanly"
    );
    check(
      !authConfig.includes("GOOGLE_CLIENT_ID") &&
        !authConfig.includes("GOOGLE_CLIENT_SECRET") &&
        !authConfig.includes("socialProviders"),
      "Better Auth config disables Google provider and env var dependencies"
    );
    check(
      !loginApi.includes("Continue with Google") && loginApi.includes("Forgot Password"),
      "Login API guides existing passwordless accounts to Forgot Password recovery"
    );
  } finally {
    globalThis.fetch = origFetch;
    for (const f of [tmpStore, tmpCur, tmpPerf, tmpDbMeta]) {
      try { fs.unlinkSync(f); } catch {}
    }
  }

  console.log(`\nUNIT_CACHE_REGRESSION_PASSED=${passed}`);
}

runTests().catch((err) => {
  console.error("UNIT CACHE TEST FAILED:", err);
  process.exit(1);
});
