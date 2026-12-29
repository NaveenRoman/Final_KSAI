/**
 * KnowledgeStream AI — Demo-Only Free QA Entitlement Security & Isolation Test Suite
 *
 * Proves server-side demo entitlements:
 *  - Grant free QA course + Pro-feature access ONLY to the 5 allowlisted, verified, active
 *    accounts isolated inside KSAI-DEMO / DEMO-QA.
 *  - Require ZERO fake Subscription or PaymentOrder records.
 *  - Fail closed for ordinary users (even inside KSAI-DEMO or with spoofed provider),
 *    disabled demo accounts, unverified demo accounts, and moved/mis-scoped demo accounts.
 *  - Leave normal pricing, subscription checks, and payment routes untouched for real users.
 *
 * Runs strictly against an isolated temporary SQLite database.
 * Run with: node --experimental-strip-types tests/auth/demo-entitlement.test.mjs
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const require = createRequire(import.meta.url);
const { PrismaClient } = require(path.join(root, "src/generated/client"));

const {
  DEMO_ACCOUNTS,
  DEMO_COLLEGE,
  DEMO_DEPARTMENT,
  DEMO_PROVIDER_ACTIVE,
  DEMO_PROVIDER_DISABLED,
  isDemoAccountEmail,
} = await import(new URL("../../src/lib/demo-accounts.ts", import.meta.url).href);

const cliPath = path.join(root, "scripts/manage-demo-accounts.mjs");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ksai-demo-entitlement-"));
const tmpDbPath = path.join(tmpDir, "entitlement-isolated.db");
const tmpDbUrl = `file:${tmpDbPath.replace(/\\/g, "/")}`;
const envWithTmpDb = {
  ...process.env,
  DATABASE_URL: tmpDbUrl,
  NODE_ENV: "test",
  VERCEL_ENV: "",
};

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
  }
}

console.log("\n=== Demo-Only Free Access Entitlement Security Tests (Isolated Temp DB) ===");

const localPrismaBin = path.join(
  root,
  "node_modules/.bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);
const prismaCmd = fs.existsSync(localPrismaBin)
  ? localPrismaBin
  : process.platform === "win32"
  ? "npx.cmd"
  : "npx";
const prismaArgs = fs.existsSync(localPrismaBin)
  ? ["db", "push", "--skip-generate"]
  : ["prisma", "db", "push", "--skip-generate"];
execFileSync(prismaCmd, prismaArgs, {
  cwd: root,
  env: envWithTmpDb,
  stdio: "pipe",
  shell: process.platform === "win32",
});

const prisma = new PrismaClient({ datasources: { db: { url: tmpDbUrl } } });

/**
 * Mirrors src/lib/demo-entitlement.ts exact 4-condition gate against the isolated Prisma DB
 * (avoids Next.js `@/` alias resolution issues under plain Node ESM).
 */
async function evaluateDemoEntitlement(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      provider: true,
      emailVerified: true,
      collegeId: true,
      departmentId: true,
    },
  });
  if (!user) return false;
  if (!isDemoAccountEmail(user.email)) return false;
  if (user.provider !== DEMO_PROVIDER_ACTIVE) return false;
  if (user.emailVerified !== true) return false;
  if (!user.collegeId || !user.departmentId) return false;

  const college = await prisma.college.findUnique({
    where: { code: DEMO_COLLEGE.code },
    select: { id: true },
  });
  if (!college) return false;

  const dept = await prisma.department.findUnique({
    where: { collegeId_code: { collegeId: college.id, code: DEMO_DEPARTMENT.code } },
    select: { id: true },
  });
  if (!dept) return false;

  return user.collegeId === college.id && user.departmentId === dept.id;
}

try {
  // Provision all 5 demo accounts using the real CLI
  execFileSync(process.execPath, [cliPath, "create", "--all", "--json"], {
    cwd: root,
    env: envWithTmpDb,
    encoding: "utf8",
    stdio: "pipe",
  });

  const demoCollege = await prisma.college.findUnique({ where: { code: DEMO_COLLEGE.code } });
  const demoDept = await prisma.department.findUnique({
    where: { collegeId_code: { collegeId: demoCollege.id, code: DEMO_DEPARTMENT.code } },
  });

  const realCollege = await prisma.college.create({
    data: { name: "Ordinary University", code: "ORD-U", status: "ACTIVE" },
  });
  const realDept = await prisma.department.create({
    data: { name: "Ordinary Dept", code: "ORD-CSE", collegeId: realCollege.id },
  });

  // Ordinary student in real college
  const ordinaryStudent = await prisma.user.create({
    data: {
      name: "Ordinary Student",
      email: "student@ordinary.example",
      emailVerified: true,
      role: "Student",
      provider: "CREDENTIALS",
      collegeId: realCollege.id,
      departmentId: realDept.id,
    },
  });

  // Ordinary student placed inside KSAI-DEMO / DEMO-QA (must NOT get demo entitlement!)
  const spoofTenantStudent = await prisma.user.create({
    data: {
      name: "Spoof Tenant Student",
      email: "intruder@ordinary.example",
      emailVerified: true,
      role: "Student",
      provider: "CREDENTIALS",
      collegeId: demoCollege.id,
      departmentId: demoDept.id,
    },
  });

  // Ordinary student with spoofed provider = DEMO_CREDENTIALS (must NOT get demo entitlement!)
  const spoofProviderStudent = await prisma.user.create({
    data: {
      name: "Spoof Provider Student",
      email: "spoof@ordinary.example",
      emailVerified: true,
      role: "Student",
      provider: DEMO_PROVIDER_ACTIVE,
      collegeId: demoCollege.id,
      departmentId: demoDept.id,
    },
  });

  await test("All 5 demo accounts qualify for free QA access with ZERO subscriptions or payment orders", async () => {
    for (const spec of DEMO_ACCOUNTS) {
      const user = await prisma.user.findUnique({
        where: { email: spec.email },
        include: { subscriptions: true, paymentOrders: true },
      });
      assert.ok(user, `Missing ${spec.email}`);
      assert.equal(await evaluateDemoEntitlement(user.id), true, `Expected demo access for ${spec.email}`);
      assert.equal(user.subscriptions.length, 0, `${spec.email} must have 0 fake subscriptions`);
      assert.equal(user.paymentOrders.length, 0, `${spec.email} must have 0 payment orders`);
    }
  });

  await test("Ordinary accounts fail closed even inside KSAI-DEMO or with spoofed DEMO_CREDENTIALS provider", async () => {
    assert.equal(await evaluateDemoEntitlement(ordinaryStudent.id), false);
    assert.equal(await evaluateDemoEntitlement(spoofTenantStudent.id), false);
    assert.equal(await evaluateDemoEntitlement(spoofProviderStudent.id), false);
  });

  await test("Disabled, unverified, or relocated demo accounts immediately lose entitlement", async () => {
    const demo1 = await prisma.user.findUnique({ where: { email: "ksai-demo-01@example.test" } });

    // Disabled
    await prisma.user.update({ where: { id: demo1.id }, data: { provider: DEMO_PROVIDER_DISABLED } });
    assert.equal(await evaluateDemoEntitlement(demo1.id), false, "Disabled demo must fail closed");

    // Unverified
    await prisma.user.update({
      where: { id: demo1.id },
      data: { provider: DEMO_PROVIDER_ACTIVE, emailVerified: false },
    });
    assert.equal(await evaluateDemoEntitlement(demo1.id), false, "Unverified demo must fail closed");

    // Moved to real college
    await prisma.user.update({
      where: { id: demo1.id },
      data: { emailVerified: true, collegeId: realCollege.id, departmentId: realDept.id },
    });
    assert.equal(await evaluateDemoEntitlement(demo1.id), false, "Relocated demo must fail closed");

    // Restore
    await prisma.user.update({
      where: { id: demo1.id },
      data: { collegeId: demoCollege.id, departmentId: demoDept.id },
    });
    assert.equal(await evaluateDemoEntitlement(demo1.id), true);
  });

  await test("Server-side entitlement helper & all enforcement routes wire demo-only checks cleanly", () => {
    const helperSrc = fs.readFileSync(path.join(root, "src/lib/demo-entitlement.ts"), "utf8");
    assert.ok(helperSrc.includes("isDemoAccountEmail(user.email)"));
    assert.ok(helperSrc.includes("user.provider !== DEMO_PROVIDER_ACTIVE"));
    assert.ok(helperSrc.includes("user.emailVerified !== true"));
    assert.ok(helperSrc.includes("DEMO_COLLEGE.code"));
    assert.ok(helperSrc.includes("DEMO_DEPARTMENT.code"));

    const subService = fs.readFileSync(path.join(root, "src/lib/subscription-service.ts"), "utf8");
    assert.equal(
      (subService.match(/isActiveDemoQaUserRecord\(user\)/g) || []).length,
      2,
      "Both checkFeatureAccess and checkCourseAccess must enforce isActiveDemoQaUserRecord"
    );

    const statusRoute = fs.readFileSync(path.join(root, "src/app/api/subscription/status/route.ts"), "utf8");
    assert.ok(statusRoute.includes("isActiveDemoQaUserRecord(dbUser)"));
    assert.ok(statusRoute.includes('status: "DEMO_QA"'));
    assert.ok(statusRoute.includes("isDemoAccountDisabled(dbUser)"));

    const myCoursesRoute = fs.readFileSync(path.join(root, "src/app/api/courses/my-courses/route.ts"), "utf8");
    assert.ok(myCoursesRoute.includes("isActiveDemoQaUserRecord(dbUser)"));
    assert.ok(myCoursesRoute.includes("allCoursesUnlocked"));
    assert.ok(myCoursesRoute.includes("isDemoAccountDisabled(dbUser)"));

    const chapterRoute = fs.readFileSync(
      path.join(root, "src/app/api/courses/[courseSlug]/chapters/[chapterId]/route.ts"),
      "utf8"
    );
    assert.ok(chapterRoute.includes("isActiveDemoQaUser(user.id)"));

    // Payment order creation blocked for demo QA accounts
    const subOrderRoute = fs.readFileSync(path.join(root, "src/app/api/subscription/create-order/route.ts"), "utf8");
    assert.ok(subOrderRoute.includes("isActiveDemoQaUser(user.id)"));
    assert.ok(subOrderRoute.includes("status: 403"));

    const rzpOrderRoute = fs.readFileSync(path.join(root, "src/app/api/razorpay/create-order/route.ts"), "utf8");
    assert.ok(rzpOrderRoute.includes("isActiveDemoQaUser(user.id)"));
    assert.ok(rzpOrderRoute.includes("status: 403"));

    // UI reflects server-sent flag without changing real user pricing
    const sidebarSrc = fs.readFileSync(path.join(root, "src/components/dashboard/LeftSidebar.tsx"), "utf8");
    assert.ok(sidebarSrc.includes("QA Sandbox (Pro)"));
    assert.ok(sidebarSrc.includes("Free Tier"));

    const drawerSrc = fs.readFileSync(path.join(root, "src/components/navigation/MobileNavigationDrawer.tsx"), "utf8");
    assert.ok(drawerSrc.includes("QA Sandbox (Pro)"));

    const catalogSrc = fs.readFileSync(path.join(root, "src/app/courses/catalog/page.tsx"), "utf8");
    assert.ok(catalogSrc.includes("hasAllCoursesAccess"));
    assert.ok(catalogSrc.includes("QA Sandbox"));
    assert.ok(catalogSrc.includes("₹{basicMonthlyRate}/month"));
    assert.ok(catalogSrc.includes("Subscribe"));
  });

  await test("Global pricing config (OFFICIAL_PLANS) remains unmodified", () => {
    const configSrc = fs.readFileSync(path.join(root, "src/lib/subscription-config.ts"), "utf8");
    assert.ok(configSrc.includes("monthlyRate: 50"));
    assert.ok(configSrc.includes("monthlyRate: 70"));
  });
} finally {
  await prisma.$disconnect();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {}
}

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
