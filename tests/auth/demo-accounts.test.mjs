/**
 * KnowledgeStream AI — Secure 5-User Demo Accounts Security & Isolation Test Suite
 * Runs ONLY against an isolated temporary SQLite database (never touches prisma/dev.db or production).
 * Run with: node --experimental-strip-types tests/auth/demo-accounts.test.mjs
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
const bcrypt = require(path.join(root, "node_modules/bcryptjs"));
const { PrismaClient } = require(path.join(root, "src/generated/client"));

const {
  DEMO_ACCOUNTS,
  DEMO_PROVIDER_ACTIVE,
  DEMO_PROVIDER_DISABLED,
  generateDemoPassword,
  isDemoAccountDisabled,
  isDemoAccountEmail,
} = await import(new URL("../../src/lib/demo-accounts.ts", import.meta.url).href);

const {
  MAX_LOGIN_FAILURES_PER_EMAIL,
  MAX_LOGIN_FAILURES_PER_IP,
  _getRateLimitMapSizes,
  _resetLoginRateLimits,
  checkLoginRateLimit,
  clearLoginFailures,
  extractClientIp,
  recordLoginFailure,
} = await import(new URL("../../src/lib/auth-rate-limit.ts", import.meta.url).href);

const { normalizeUserRole } = await import(new URL("../../src/lib/roles.ts", import.meta.url).href);

const cliPath = path.join(root, "scripts/manage-demo-accounts.mjs");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ksai-demo-test-"));
const tmpDbPath = path.join(tmpDir, "demo-isolated.db");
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

function runCli(args, extraEnv = {}) {
  return execFileSync(process.execPath, [cliPath, ...args], {
    cwd: root,
    env: { ...envWithTmpDb, ...extraEnv },
    encoding: "utf8",
    stdio: "pipe",
  });
}

console.log("\n=== Secure 5-User Demo Account & Login Security Tests (Isolated Temp DB) ===");

// Bootstrap schema in isolated temporary SQLite database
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

try {
  // Seed a simulated real student in a separate real college + a real SUPER_ADMIN account
  const realCollege = await prisma.college.create({
    data: { name: "Real Production University", code: "REAL-U", status: "ACTIVE" },
  });
  const realDept = await prisma.department.create({
    data: { name: "Computer Science", code: "CSE", collegeId: realCollege.id },
  });
  const realAdminHash = await bcrypt.hash("AdminOnly!Strong#999", 10);
  const realStudentHash = await bcrypt.hash("RealStudent!Pass#888", 10);

  const realAdmin = await prisma.user.create({
    data: {
      name: "Production Admin",
      email: "admin@real-university.example",
      emailVerified: true,
      passwordHash: realAdminHash,
      role: "SUPER_ADMIN",
      provider: "CREDENTIALS",
      collegeId: realCollege.id,
      departmentId: realDept.id,
    },
  });
  const realStudent = await prisma.user.create({
    data: {
      name: "Real Student Private",
      email: "alice@real-university.example",
      emailVerified: true,
      passwordHash: realStudentHash,
      role: "Student",
      provider: "CREDENTIALS",
      collegeId: realCollege.id,
      departmentId: realDept.id,
    },
  });
  await prisma.activityLog.create({
    data: {
      userId: realStudent.id,
      actionType: "PRIVATE_STUDY",
      metadata: JSON.stringify({ secretNote: "CONFIDENTIAL_REAL_USER_DATA" }),
    },
  });

  let createdCreds = [];

  await test("Spec defines 5 reserved @example.test accounts with least-privilege roles and zero admins", () => {
    assert.equal(DEMO_ACCOUNTS.length, 5);
    assert.deepEqual(
      DEMO_ACCOUNTS.map((a) => a.username),
      ["ksai-demo-01", "ksai-demo-02", "ksai-demo-03", "ksai-demo-04", "ksai-demo-05"]
    );
    for (const a of DEMO_ACCOUNTS) {
      assert.ok(a.email.endsWith("@example.test"), `${a.email} must use reserved @example.test`);
      const norm = normalizeUserRole(a.role);
      assert.notEqual(norm, "SUPER_ADMIN");
      assert.notEqual(norm, "COLLEGE_ADMIN");
      assert.notEqual(norm, "DEPARTMENT_ADMIN");
    }
    assert.equal(DEMO_ACCOUNTS[0].normalizedRole, "STUDENT");
    assert.equal(DEMO_ACCOUNTS[1].normalizedRole, "STUDENT");
    assert.equal(DEMO_ACCOUNTS[2].normalizedRole, "STUDENT");
    assert.equal(DEMO_ACCOUNTS[3].normalizedRole, "FACULTY");
    assert.equal(DEMO_ACCOUNTS[4].normalizedRole, "STUDENT");
    assert.equal(isDemoAccountEmail("admin@real-university.example"), false);
  });

  await test("generateDemoPassword produces unique high-entropy passwords", () => {
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      const p = generateDemoPassword(24);
      assert.ok(p.length >= 24);
      assert.ok(/[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p));
      assert.ok(!seen.has(p));
      seen.add(p);
    }
  });

  await test("CLI create provisions 5 isolated demo users with distinct bcrypt-hashed passwords and no subscriptions", async () => {
    const out = runCli(["create", "--json"]);
    const parsed = JSON.parse(out);
    assert.equal(parsed.createdCount, 5);
    assert.equal(parsed.skippedCount, 0);
    createdCreds = parsed.credentials;
    assert.equal(createdCreds.length, 5);

    const pwSet = new Set(createdCreds.map((c) => c.password));
    assert.equal(pwSet.size, 5, "Every demo account must have a unique password");

    for (const c of createdCreds) {
      const user = await prisma.user.findUnique({
        where: { email: c.email },
        include: { accounts: true, subscriptions: true },
      });
      assert.ok(user, `Missing user ${c.email}`);
      assert.equal(user.emailVerified, true);
      assert.equal(user.provider, DEMO_PROVIDER_ACTIVE);
      assert.notEqual(user.passwordHash, c.password, "Plaintext password must NEVER be stored");
      assert.ok(user.passwordHash.startsWith("$2"), "Password must be bcrypt-hashed");
      assert.equal(await bcrypt.compare(c.password, user.passwordHash), true);
      assert.equal(await bcrypt.compare("WrongPassword!123", user.passwordHash), false);
      assert.equal(user.accounts.length, 1);
      assert.equal(user.accounts[0].providerId, "credential");
      assert.equal(user.accounts[0].password, user.passwordHash);
      assert.equal(user.subscriptions.length, 0, "Demo accounts must NOT receive paid subscriptions");
      assert.notEqual(user.collegeId, realCollege.id, "Demo accounts must be isolated from real college");
    }
  });

  await test("CLI create is idempotent and does NOT reset existing demo passwords", async () => {
    const before = await prisma.user.findMany({
      where: { email: { in: DEMO_ACCOUNTS.map((a) => a.email) } },
      select: { id: true, email: true, passwordHash: true },
    });

    const out = runCli(["create", "--json"]);
    const parsed = JSON.parse(out);
    assert.equal(parsed.createdCount, 0);
    assert.equal(parsed.skippedCount, 5);
    assert.equal(parsed.credentials.length, 0);

    const after = await prisma.user.findMany({
      where: { email: { in: DEMO_ACCOUNTS.map((a) => a.email) } },
      select: { id: true, email: true, passwordHash: true },
    });
    for (const b of before) {
      const a = after.find((x) => x.email === b.email);
      assert.equal(a.id, b.id);
      assert.equal(a.passwordHash, b.passwordHash, `Password hash mutated for ${b.email}`);
    }
  });

  await test("CLI status never leaks passwords or hashes", () => {
    const out = runCli(["status"]);
    for (const c of createdCreds) {
      assert.ok(!out.includes(c.password), "Status output leaked plaintext password!");
    }
    assert.ok(!out.includes("$2a$") && !out.includes("$2b$"), "Status output leaked bcrypt hash!");
  });

  await test("Cross-account isolation & Faculty scoping prevent seeing real users or admin access", async () => {
    const demo1 = await prisma.user.findUnique({ where: { email: "ksai-demo-01@example.test" } });
    const demo2 = await prisma.user.findUnique({ where: { email: "ksai-demo-02@example.test" } });
    const demo4 = await prisma.user.findUnique({ where: { email: "ksai-demo-04@example.test" } });

    assert.notEqual(demo1.id, demo2.id);
    assert.equal(normalizeUserRole(demo1.role), "STUDENT");
    assert.equal(normalizeUserRole(demo4.role), "FACULTY");
    assert.notEqual(normalizeUserRole(demo4.role), "SUPER_ADMIN");

    // Simulate exact faculty/route.ts cohort filter for ksai-demo-04
    const visibleStudents = await prisma.user.findMany({
      where: {
        role: { in: ["STUDENT", "Student", "User"] },
        departmentId: demo4.departmentId,
      },
      select: { email: true },
    });
    const visibleEmails = new Set(visibleStudents.map((s) => s.email));
    assert.ok(visibleEmails.has("ksai-demo-01@example.test"));
    assert.ok(visibleEmails.has("ksai-demo-05@example.test"));
    assert.ok(!visibleEmails.has(realStudent.email), "Faculty demo account MUST NOT see real students!");
    assert.ok(!visibleEmails.has(realAdmin.email));
  });

  await test("CLI disable/enable revokes sessions, marks disabled, and preserves password on re-enable", async () => {
    const demo1 = await prisma.user.findUnique({ where: { email: "ksai-demo-01@example.test" } });
    const origCred = createdCreds.find((c) => c.username === "ksai-demo-01");
    await prisma.session.create({
      data: {
        userId: demo1.id,
        token: "test-session-token-1234567890",
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    runCli(["disable", "--account", "ksai-demo-01"]);
    const disabledUser = await prisma.user.findUnique({
      where: { id: demo1.id },
      include: { sessions: true },
    });
    assert.equal(isDemoAccountDisabled(disabledUser), true);
    assert.equal(disabledUser.sessions.length, 0, "Disable must revoke active sessions");

    runCli(["enable", "--account", "ksai-demo-01"]);
    const enabledUser = await prisma.user.findUnique({ where: { id: demo1.id } });
    assert.equal(isDemoAccountDisabled(enabledUser), false);
    assert.equal(await bcrypt.compare(origCred.password, enabledUser.passwordHash), true);
  });

  await test("CLI reset-password rotates password, revokes sessions, and rejects old password", async () => {
    const demo2 = await prisma.user.findUnique({ where: { email: "ksai-demo-02@example.test" } });
    const oldCred = createdCreds.find((c) => c.username === "ksai-demo-02");
    await prisma.session.create({
      data: {
        userId: demo2.id,
        token: "test-session-token-reset-987654",
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    const out = runCli(["reset-password", "--account", "ksai-demo-02", "--json"]);
    const parsed = JSON.parse(out);
    assert.equal(parsed.rotatedCount, 1);
    const newPassword = parsed.credentials[0].password;
    assert.notEqual(newPassword, oldCred.password);

    const updated = await prisma.user.findUnique({
      where: { id: demo2.id },
      include: { accounts: true, sessions: true },
    });
    assert.equal(updated.sessions.length, 0);
    assert.equal(await bcrypt.compare(oldCred.password, updated.passwordHash), false);
    assert.equal(await bcrypt.compare(newPassword, updated.passwordHash), true);
    assert.equal(updated.accounts[0].password, updated.passwordHash);
  });

  await test("CLI refuses targeting real accounts, unmanaged providers, or production/remote DBs", async () => {
    assert.throws(() => runCli(["disable", "--account", "admin@real-university.example"]));
    assert.throws(() => runCli(["delete", "--account", "ksai-demo-01"])); // missing --confirm-demo-only
    assert.throws(() => runCli(["create"], { VERCEL_ENV: "production" }));
    assert.throws(() => runCli(["create"], { NODE_ENV: "production" }));
    assert.throws(() =>
      runCli(["create"], {
        VERCEL_ENV: "",
        NODE_ENV: "development",
        DATABASE_URL: "postgresql://user:pass@ep-example.neon.tech/neondb?sslmode=require",
      })
    );
    assert.throws(() =>
      runCli(["create"], {
        VERCEL_ENV: "",
        NODE_ENV: "development",
        DIRECT_URL: "postgresql://user:pass@ep-example.neon.tech/neondb?sslmode=require",
      })
    );
    assert.throws(() =>
      runCli(["create"], {
        VERCEL_ENV: "",
        NODE_ENV: "development",
        DATABASE_URL: "not-a-valid-db-url",
      })
    );
    assert.throws(() =>
      runCli(["create", "--output", path.join(root, "src/not-ignored.txt")])
    );

    // Ownership guard refuses deleting/disabling an allowlisted email whose provider is not demo-managed
    const demo5 = await prisma.user.findUnique({ where: { email: "ksai-demo-05@example.test" } });
    await prisma.user.update({ where: { id: demo5.id }, data: { provider: "CREDENTIALS" } });
    try {
      assert.throws(() => runCli(["disable", "--account", "ksai-demo-05"]));
      assert.throws(() => runCli(["reset-password", "--account", "ksai-demo-05"]));
      assert.throws(() => runCli(["delete", "--confirm-demo-only", "--account", "ksai-demo-05"]));
    } finally {
      await prisma.user.update({ where: { id: demo5.id }, data: { provider: DEMO_PROVIDER_ACTIVE } });
    }
  });

  await test("CLI guards .env auto-load remote PostgreSQL URL even when process.env.DATABASE_URL is unset", () => {
    const fakeRepo = fs.mkdtempSync(path.join(os.tmpdir(), "ksai-env-guard-"));
    try {
      fs.mkdirSync(path.join(fakeRepo, "scripts"), { recursive: true });
      fs.mkdirSync(path.join(fakeRepo, "src/lib"), { recursive: true });
      fs.copyFileSync(cliPath, path.join(fakeRepo, "scripts/manage-demo-accounts.mjs"));
      fs.copyFileSync(
        path.join(root, "src/lib/demo-accounts.json"),
        path.join(fakeRepo, "src/lib/demo-accounts.json")
      );
      fs.writeFileSync(
        path.join(fakeRepo, ".env"),
        'DATABASE_URL="postgresql://user:secret@ep-prod.neon.tech/neondb?sslmode=require"\n',
        "utf8"
      );

      const cleanEnv = { ...process.env };
      delete cleanEnv.DATABASE_URL;
      delete cleanEnv.DIRECT_URL;
      cleanEnv.VERCEL_ENV = "";
      cleanEnv.NODE_ENV = "development";

      let stderr = "";
      let failed = false;
      try {
        execFileSync(
          process.execPath,
          [path.join(fakeRepo, "scripts/manage-demo-accounts.mjs"), "create", "--all"],
          { cwd: fakeRepo, env: cleanEnv, encoding: "utf8", stdio: "pipe" }
        );
      } catch (err) {
        failed = true;
        stderr = (err.stderr || "").toString();
      }
      assert.equal(failed, true, "CLI must refuse remote PostgreSQL from .env even without process.env.DATABASE_URL");
      assert.ok(!stderr.includes("secret"), "Error output must never leak DB credentials");
      assert.ok(!stderr.includes("ep-prod.neon.tech"), "Error output must never leak DB hostname");
    } finally {
      fs.rmSync(fakeRepo, { recursive: true, force: true });
    }
  });

  await test("CLI enforces explicit command, flag values, explicit targets, and tenant-last creation", async () => {
    assert.throws(() => runCli([]));
    assert.throws(() => runCli(["--unknown-flag"]));
    assert.throws(() => runCli(["create", "--account"]));
    assert.throws(() => runCli(["create", "--output"]));
    assert.throws(() => runCli(["create", "--account", "--all"]));
    assert.throws(() => runCli(["disable"]));
    assert.throws(() => runCli(["enable"]));
    assert.throws(() => runCli(["delete", "--confirm-demo-only"]));
    assert.throws(() => runCli(["disable", "--account", "ksai-demo-01", "--all"]));

    // --help exits 0 without touching DB
    const helpOut = runCli(["--help"]);
    assert.ok(helpOut.includes("Usage: node scripts/manage-demo-accounts.mjs"));

    // Invalid --account fails before creating demo tenant in a fresh DB
    const freshDbPath = path.join(tmpDir, "fresh-no-tenant.db");
    const freshDbUrl = `file:${freshDbPath.replace(/\\/g, "/")}`;
    execFileSync(prismaCmd, prismaArgs, {
      cwd: root,
      env: { ...envWithTmpDb, DATABASE_URL: freshDbUrl },
      stdio: "pipe",
      shell: process.platform === "win32",
    });
    assert.throws(() => runCli(["create", "--account", "not-a-demo"], { DATABASE_URL: freshDbUrl }));
    const freshPrisma = new PrismaClient({ datasources: { db: { url: freshDbUrl } } });
    try {
      const demoCollegeCount = await freshPrisma.college.count({ where: { code: "KSAI-DEMO" } });
      assert.equal(demoCollegeCount, 0, "Invalid --account must NOT create KSAI-DEMO tenant");
    } finally {
      await freshPrisma.$disconnect();
    }
  });

  await test("CLI --output suppresses plaintext stdout in both text and --json modes", () => {
    const outFile = path.join(tmpDir, "demo-credentials-rotated.txt");
    const stdout = runCli(["reset-password", "--account", "ksai-demo-03", "--output", outFile]);
    assert.ok(fs.existsSync(outFile), "Expected credential output file to be created");
    const content = fs.readFileSync(outFile, "utf8");
    const pwMatch = content.match(/password=(.+)/);
    assert.ok(pwMatch && pwMatch[1].trim().length >= 24);
    assert.ok(!stdout.includes(pwMatch[1].trim()), "Plaintext password must NOT be echoed to stdout when --output is used");

    const outFileJson = path.join(tmpDir, "demo-credentials-rotated-json.txt");
    const jsonStdout = runCli([
      "reset-password",
      "--account",
      "ksai-demo-03",
      "--output",
      outFileJson,
      "--json",
    ]);
    const parsed = JSON.parse(jsonStdout);
    assert.equal(parsed.credentialsOmitted, true);
    assert.equal("credentials" in parsed, false, "--json with --output must omit credentials array");
    const jsonFilePw = fs.readFileSync(outFileJson, "utf8").match(/password=(.+)/)[1].trim();
    assert.ok(!jsonStdout.includes(jsonFilePw), "--json stdout must NOT contain plaintext password when --output is used");
  });

  await test("Better Auth marks role, provider, googleId, and passwordHash immutable (input: false)", () => {
    const authSrc = fs.readFileSync(path.join(root, "src/lib/auth.ts"), "utf8");
    for (const field of ["role", "provider", "googleId", "passwordHash"]) {
      const re = new RegExp(`${field}:\\s*\\{[^}]*input:\\s*false[^}]*\\}`);
      assert.ok(re.test(authSrc), `Expected ${field} to set input: false in src/lib/auth.ts`);
    }
    assert.ok(authSrc.includes('if ("provider" in user)'), "user.update.before must also strip provider");
    assert.ok(authSrc.includes("delete user.provider"), "user.update.before must delete provider");

    // Verify signup route persists immutable fields via db.user.update instead of auth.api.signUpEmail body
    const signupSrc = fs.readFileSync(path.join(root, "src/app/api/auth/signup/route.ts"), "utf8");
    const signUpCall = signupSrc.slice(
      signupSrc.indexOf("auth.api.signUpEmail"),
      signupSrc.indexOf("if (!sessionResponse.ok)")
    );
    for (const field of ["role:", "provider:", "googleId:", "passwordHash"]) {
      assert.ok(!signUpCall.includes(field), `signup/route.ts must not pass ${field} into signUpEmail body`);
    }
    assert.ok(signupSrc.includes("db.user.update("), "signup/route.ts must persist immutable fields via db.user.update");
  });

  await test("Catch-all route blocks direct POST /api/auth/sign-in/email rate-limit bypass", async () => {
    const catchAllSrc = fs.readFileSync(path.join(root, "src/app/api/auth/[...all]/route.ts"), "utf8");
    assert.ok(catchAllSrc.includes("/sign-in/email"));
    assert.ok(catchAllSrc.includes("status: 403"));
    assert.ok(catchAllSrc.includes("/api/auth/login"));

    // Verify login route rejects non-string credentials and logs resolved clientIp
    const loginSrc = fs.readFileSync(path.join(root, "src/app/api/auth/login/route.ts"), "utf8");
    assert.ok(loginSrc.includes('typeof email !== "string"'));
    assert.ok(loginSrc.includes('typeof password !== "string"'));
    assert.ok(loginSrc.includes("ip: clientIp"));
  });

  await test("Shared demo-accounts.json is single source of truth without CLI drift", () => {
    const cliSrc = fs.readFileSync(cliPath, "utf8");
    const tsSrc = fs.readFileSync(path.join(root, "src/lib/demo-accounts.ts"), "utf8");
    assert.ok(cliSrc.includes("demo-accounts.json"), "CLI must load shared demo-accounts.json");
    assert.ok(tsSrc.includes("demo-accounts.json"), "demo-accounts.ts must import shared demo-accounts.json");
    assert.ok(cliSrc.includes("prisma.$transaction"), "CLI mutations must use prisma.$transaction");
    assert.ok(cliSrc.includes("lstatSync"), "CLI output path guard must check symlinks via lstatSync");
  });

  await test(".gitignore blocks all demo credential report patterns", () => {
    for (const candidate of [
      "demo-credentials.txt",
      "demo-credentials-prod.txt",
      "nested/demo-credentials.json",
      "demo_credentials.txt",
    ]) {
      const ignored = execFileSync("git", ["check-ignore", "-q", candidate], {
        cwd: root,
        stdio: "ignore",
      });
      void ignored;
    }
  });

  await test("Rate limiter avoids memory growth on clean checks and prefers trusted IP headers", () => {
    _resetLoginRateLimits();
    for (let i = 0; i < 50; i++) {
      assert.equal(checkLoginRateLimit(`198.51.100.${i}`, `clean-${i}@example.test`, 1_000_000).allowed, true);
    }
    const sizes = _getRateLimitMapSizes();
    assert.equal(sizes.emails, 0, "Clean checks must not allocate persistent email map entries");
    assert.equal(sizes.ips, 0, "Clean checks must not allocate persistent IP map entries");

    const spoofedReq = new Request("https://www.knowledgestreamai.com/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        "x-real-ip": "9.10.11.12",
        "x-vercel-forwarded-for": "203.0.113.77",
      },
    });
    assert.equal(extractClientIp(spoofedReq), "203.0.113.77");

    const realIpReq = new Request("https://www.knowledgestreamai.com/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        "x-real-ip": "9.10.11.12",
      },
    });
    assert.equal(extractClientIp(realIpReq), "9.10.11.12");
  });

  await test("All auth entry points enforce disabled-demo protection", () => {
    const authSrc = fs.readFileSync(path.join(root, "src/lib/auth.ts"), "utf8");
    assert.ok(authSrc.includes("isDemoAccountDisabled(dbUser)"));
    assert.ok(authSrc.includes('new APIError("FORBIDDEN"'));
    const meSrc = fs.readFileSync(path.join(root, "src/app/api/auth/me/route.ts"), "utf8");
    assert.ok(meSrc.includes("isDemoAccountDisabled(dbUser)"));
    const resetSrc = fs.readFileSync(path.join(root, "src/app/api/auth/password/reset/route.ts"), "utf8");
    assert.ok(resetSrc.includes("isDemoAccountDisabled(user)"));
    assert.ok(resetSrc.includes("isDemoAccountEmail(user.email)"));
  });

  await test("Real production admin and student accounts remain completely untouched", async () => {
    const checkAdmin = await prisma.user.findUnique({ where: { id: realAdmin.id } });
    const checkStudent = await prisma.user.findUnique({ where: { id: realStudent.id } });
    assert.equal(checkAdmin.passwordHash, realAdminHash);
    assert.equal(checkAdmin.role, "SUPER_ADMIN");
    assert.equal(checkStudent.passwordHash, realStudentHash);
  });

  await test("Login rate limiter blocks brute force per email/IP and clears on success", () => {
    _resetLoginRateLimits();
    const t0 = 1_000_000;
    for (let i = 0; i < MAX_LOGIN_FAILURES_PER_EMAIL; i++) {
      assert.equal(checkLoginRateLimit("203.0.113.10", "ksai-demo-01@example.test", t0).allowed, true);
      recordLoginFailure("203.0.113.10", "ksai-demo-01@example.test", t0);
    }
    const blocked = checkLoginRateLimit("203.0.113.10", "ksai-demo-01@example.test", t0 + 1000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.scope, "email");
    assert.ok(blocked.retryAfterSeconds > 0);

    // Different email from same IP still allowed until IP ceiling
    assert.equal(checkLoginRateLimit("203.0.113.10", "ksai-demo-02@example.test", t0 + 1000).allowed, true);

    // Clearing failures restores login
    clearLoginFailures("203.0.113.10", "ksai-demo-01@example.test");
    assert.equal(checkLoginRateLimit("203.0.113.10", "ksai-demo-01@example.test", t0 + 1000).allowed, true);

    // IP ceiling enforcement
    _resetLoginRateLimits();
    for (let i = 0; i < MAX_LOGIN_FAILURES_PER_IP; i++) {
      recordLoginFailure("198.51.100.5", `user-${i}@example.test`, t0);
    }
    const ipBlocked = checkLoginRateLimit("198.51.100.5", "fresh@example.test", t0 + 500);
    assert.equal(ipBlocked.allowed, false);
    assert.equal(ipBlocked.scope, "ip");
  });

  await test("Login route wires rate limiting and disabled-demo rejection without changing normal auth", () => {
    const loginSrc = fs.readFileSync(path.join(root, "src/app/api/auth/login/route.ts"), "utf8");
    assert.ok(loginSrc.includes("checkLoginRateLimit(clientIp, cleanEmail)"));
    assert.ok(loginSrc.includes("status: 429"));
    assert.ok(loginSrc.includes("Retry-After"));
    assert.ok(loginSrc.includes("isDemoAccountDisabled(user)"));
    assert.ok(loginSrc.includes("clearLoginFailures(clientIp, cleanEmail)"));
    assert.ok(loginSrc.includes("auth.api.signInEmail"));
  });

  await test("CLI delete removes only demo accounts and keeps real accounts intact", async () => {
    runCli(["delete", "--confirm-demo-only", "--all"]);
    const remainingDemo = await prisma.user.count({
      where: { email: { in: DEMO_ACCOUNTS.map((a) => a.email) } },
    });
    assert.equal(remainingDemo, 0);
    const remainingReal = await prisma.user.count({
      where: { email: { in: [realAdmin.email, realStudent.email] } },
    });
    assert.equal(remainingReal, 2);
  });
} finally {
  await prisma.$disconnect();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {}
}

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
