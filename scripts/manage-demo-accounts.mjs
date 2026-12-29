/**
 * KnowledgeStream AI — Secure 5-User Demo Account Manager CLI
 *
 * Usage:
 *   node scripts/manage-demo-accounts.mjs create [--output <path>] [--allow-production]
 *   node scripts/manage-demo-accounts.mjs status
 *   node scripts/manage-demo-accounts.mjs disable [--account ksai-demo-01 | --all]
 *   node scripts/manage-demo-accounts.mjs enable  [--account ksai-demo-01 | --all]
 *   node scripts/manage-demo-accounts.mjs reset-password [--account ksai-demo-01 | --all] [--output <path>]
 *   node scripts/manage-demo-accounts.mjs delete --confirm-demo-only [--account ksai-demo-01 | --all]
 *
 * Security Guarantees:
 * - Zero hardcoded passwords anywhere in source code or DB seed files.
 * - Uses crypto.randomInt() for unique 24-character passwords per account.
 * - Hashes passwords with bcryptjs (cost 10) matching src/lib/auth.ts.
 * - Strictly allowlists the 5 reserved @example.test demo identities.
 * - Refuses to modify any existing non-demo user, admin account, or subscription.
 * - `create` is strictly idempotent: existing demo accounts keep their passwords & data.
 * - Never grants paid Subscription or fake PaymentOrder records.
 * - Displays newly generated plaintext passwords ONLY ONCE to the authorized operator.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);

const bcrypt = require("bcryptjs");
const { PrismaClient } = require(path.join(repoRoot, "src/generated/client"));

const DEMO_COLLEGE = {
  name: "KnowledgeStream AI Demo Sandbox",
  code: "KSAI-DEMO",
  location: "Internal Testing Environment",
};

const DEMO_DEPARTMENT = {
  name: "Demo QA Testing",
  code: "DEMO-QA",
};

const DEMO_PROVIDER_ACTIVE = "DEMO_CREDENTIALS";
const DEMO_PROVIDER_DISABLED = "DEMO_DISABLED";

const DEMO_ACCOUNTS = [
  {
    username: "ksai-demo-01",
    email: "ksai-demo-01@example.test",
    displayName: "Demo Tester 01 (Student)",
    role: "Student",
  },
  {
    username: "ksai-demo-02",
    email: "ksai-demo-02@example.test",
    displayName: "Demo Tester 02 (Student)",
    role: "Student",
  },
  {
    username: "ksai-demo-03",
    email: "ksai-demo-03@example.test",
    displayName: "Demo Tester 03 (Student)",
    role: "Student",
  },
  {
    username: "ksai-demo-04",
    email: "ksai-demo-04@example.test",
    displayName: "Demo Tester 04 (Faculty)",
    role: "FACULTY",
  },
  {
    username: "ksai-demo-05",
    email: "ksai-demo-05@example.test",
    displayName: "Demo Tester 05 (Student)",
    role: "Student",
  },
];

const DEMO_EMAIL_ALLOWLIST = new Set(DEMO_ACCOUNTS.map((a) => a.email));

function generateDemoPassword(length = 24) {
  const safeLen = Math.max(20, length);
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^*_-+=";
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];
  while (chars.length < safeLen) {
    chars.push(all[crypto.randomInt(all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args[0] && !args[0].startsWith("--") ? args[0] : "create";
  const flags = {
    account: null,
    all: false,
    output: null,
    allowProduction: false,
    confirmDemoOnly: false,
    json: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--account" && args[i + 1]) {
      flags.account = args[++i].toLowerCase().trim();
    } else if (arg === "--all") {
      flags.all = true;
    } else if (arg === "--output" && args[i + 1]) {
      flags.output = path.resolve(args[++i]);
    } else if (arg === "--allow-production") {
      flags.allowProduction = true;
    } else if (arg === "--confirm-demo-only") {
      flags.confirmDemoOnly = true;
    } else if (arg === "--json") {
      flags.json = true;
    }
  }
  return { command, flags };
}

function selectTargetAccounts(flags) {
  if (flags.account) {
    const match = DEMO_ACCOUNTS.find((a) => a.username === flags.account || a.email === flags.account);
    if (!match) {
      throw new Error(
        `Refusing operation: '${flags.account}' is not in the reserved 5-account demo allowlist (ksai-demo-01..05).`
      );
    }
    return [match];
  }
  return DEMO_ACCOUNTS;
}

function isRemotePostgresUrl(url) {
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    return false;
  }
  try {
    const parsed = new URL(url);
    const host = (parsed.hostname || "").toLowerCase();
    return host !== "localhost" && host !== "127.0.0.1" && host !== "::1";
  } catch {
    return true;
  }
}

function isManagedDemoProvider(provider) {
  return provider === DEMO_PROVIDER_ACTIVE || provider === DEMO_PROVIDER_DISABLED;
}

function assertDemoOwnership(user, spec) {
  if (!DEMO_EMAIL_ALLOWLIST.has(spec.email) || !DEMO_EMAIL_ALLOWLIST.has(user.email)) {
    throw new Error(`Allowlist guard triggered for ${spec.email}`);
  }
  if (!isManagedDemoProvider(user.provider)) {
    throw new Error(
      `Ownership guard: refusing to modify '${spec.email}' because provider='${user.provider}' is not a managed demo account.`
    );
  }
}

function assertSafeEnvironment(command, flags) {
  const isProd =
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production" ||
    isRemotePostgresUrl(process.env.DATABASE_URL);

  if (command !== "status" && isProd && !flags.allowProduction) {
    throw new Error(
      "Safety guard: refusing to mutate demo accounts against a production or remote PostgreSQL environment without explicit --allow-production flag."
    );
  }
}

function resolveRealCandidate(targetPath) {
  const missing = [];
  let current = path.resolve(targetPath);
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    missing.unshift(path.basename(current));
    current = parent;
  }
  const realBase = fs.existsSync(current) ? fs.realpathSync(current) : current;
  return path.join(realBase, ...missing);
}

function assertNotInsideTrackedRepoPath(outPath) {
  const realRepo = fs.realpathSync(repoRoot);
  const realOut = resolveRealCandidate(outPath);
  const rel = path.relative(realRepo, realOut);
  const base = path.basename(realOut);
  const isInsideRepo = rel && !rel.startsWith("..") && !path.isAbsolute(rel);
  if (isInsideRepo && !base.startsWith("demo-credentials") && !base.startsWith("demo_credentials")) {
    throw new Error(
      `Safety guard: --output inside the repo must be named demo-credentials* (gitignored), or use a path outside the repo.`
    );
  }
}

async function ensureDemoTenant(prisma) {
  const college = await prisma.college.upsert({
    where: { code: DEMO_COLLEGE.code },
    update: {},
    create: {
      name: DEMO_COLLEGE.name,
      code: DEMO_COLLEGE.code,
      location: DEMO_COLLEGE.location,
      status: "ACTIVE",
    },
  });

  const department = await prisma.department.upsert({
    where: {
      collegeId_code: {
        collegeId: college.id,
        code: DEMO_DEPARTMENT.code,
      },
    },
    update: {},
    create: {
      name: DEMO_DEPARTMENT.name,
      code: DEMO_DEPARTMENT.code,
      collegeId: college.id,
    },
  });

  return { college, department };
}

function writeCredentialReportIfRequested(outPath, rows) {
  if (!outPath || rows.length === 0) return;
  assertNotInsideTrackedRepoPath(outPath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const lines = [
    "# KnowledgeStream AI — ONE-TIME DEMO CREDENTIAL REPORT",
    `# Generated: ${new Date().toISOString()}`,
    "# Distribute each credential securely to its assigned tester, then DELETE this file.",
    "# NEVER commit this file to Git or paste it into public logs/tickets.",
    "",
    ...rows.map(
      (r) =>
        `${r.username} | ${r.email} | role=${r.role} | password=${r.password}`
    ),
    "",
  ];
  fs.writeFileSync(outPath, lines.join("\n"), { encoding: "utf8", mode: 0o600 });
}

function printOnceTable(rows, title) {
  if (rows.length === 0) return;
  console.log(`\n=== ${title} (DISPLAYED ONCE — DO NOT COMMIT) ===`);
  console.log("USERNAME      | EMAIL                      | ROLE    | PASSWORD");
  console.log("--------------+----------------------------+---------+-------------------------");
  for (const r of rows) {
    console.log(
      `${r.username.padEnd(13)} | ${r.email.padEnd(26)} | ${r.role.padEnd(7)} | ${r.password}`
    );
  }
  console.log("");
}

async function cmdCreate(prisma, flags) {
  const { college, department } = await ensureDemoTenant(prisma);
  const targets = selectTargetAccounts(flags);
  const createdCredentials = [];
  const skipped = [];

  for (const spec of targets) {
    if (!DEMO_EMAIL_ALLOWLIST.has(spec.email)) {
      throw new Error(`Allowlist guard triggered for ${spec.email}`);
    }

    const existing = await prisma.user.findUnique({ where: { email: spec.email } });
    if (existing) {
      // STRICT IDEMPOTENCY: never overwrite password or data of an existing demo account
      skipped.push(spec.username);
      continue;
    }

    const plainPassword = generateDemoPassword(24);
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: spec.displayName,
          email: spec.email,
          emailVerified: true, // Provisioned directly by authorized operator for reserved @example.test
          passwordHash,
          role: spec.role,
          provider: DEMO_PROVIDER_ACTIVE,
          college: college.name,
          department: department.name,
          collegeId: college.id,
          departmentId: department.id,
        },
      });

      await tx.account.create({
        data: {
          userId: user.id,
          accountId: user.id,
          providerId: "credential",
          password: passwordHash,
        },
      });
    });

    createdCredentials.push({
      username: spec.username,
      email: spec.email,
      role: spec.role,
      password: plainPassword,
    });
  }

  if (flags.json) {
    console.log(
      JSON.stringify({
        command: "create",
        createdCount: createdCredentials.length,
        skippedCount: skipped.length,
        skipped,
        credentials: createdCredentials,
      })
    );
    return;
  }

  if (createdCredentials.length > 0 && flags.output) {
    writeCredentialReportIfRequested(flags.output, createdCredentials);
    console.log(
      `One-time credential report written to: ${flags.output} (plaintext omitted from stdout for safety).`
    );
  } else {
    printOnceTable(createdCredentials, "NEW DEMO CREDENTIALS");
  }
  console.log(
    `Summary: created=${createdCredentials.length}, skipped_existing=${skipped.length}${skipped.length ? ` (${skipped.join(", ")})` : ""}`
  );
  console.log("Isolated sandbox tenant: KSAI-DEMO / DEMO-QA. Zero paid subscriptions created.");
}

async function cmdStatus(prisma, flags) {
  const demoCollege = await prisma.college.findUnique({ where: { code: DEMO_COLLEGE.code } });
  const demoDept = demoCollege
    ? await prisma.department.findUnique({
        where: { collegeId_code: { collegeId: demoCollege.id, code: DEMO_DEPARTMENT.code } },
      })
    : null;
  const rows = [];
  for (const spec of DEMO_ACCOUNTS) {
    const user = await prisma.user.findUnique({
      where: { email: spec.email },
      select: {
        id: true,
        email: true,
        role: true,
        provider: true,
        emailVerified: true,
        collegeId: true,
        departmentId: true,
        _count: { select: { sessions: true, subscriptions: true } },
      },
    });
    const tenantIsolated = Boolean(
      user &&
        demoCollege &&
        demoDept &&
        user.collegeId === demoCollege.id &&
        user.departmentId === demoDept.id
    );
    rows.push({
      username: spec.username,
      email: spec.email,
      exists: Boolean(user),
      role: user?.role || null,
      status: !user
        ? "MISSING"
        : user.provider === DEMO_PROVIDER_DISABLED
        ? "DISABLED"
        : !isManagedDemoProvider(user.provider)
        ? "UNMANAGED"
        : "ACTIVE",
      emailVerified: Boolean(user?.emailVerified),
      tenantIsolated: user ? tenantIsolated : null,
      activeSessions: user?._count?.sessions || 0,
      subscriptions: user?._count?.subscriptions || 0,
    });
  }

  if (flags.json) {
    console.log(JSON.stringify({ command: "status", accounts: rows }));
    return;
  }
  console.log("\n=== Demo Account Status (No secrets displayed) ===");
  for (const r of rows) {
    console.log(
      `${r.username.padEnd(13)} | ${r.email.padEnd(26)} | ${r.status.padEnd(9)} | role=${(r.role || "-").padEnd(7)} | verified=${r.emailVerified} | isolated=${String(r.tenantIsolated)} | sessions=${r.activeSessions} | subs=${r.subscriptions}`
    );
  }
  console.log("");
}

async function cmdSetDisabled(prisma, flags, disable) {
  const targets = selectTargetAccounts(flags);
  const updated = [];

  for (const spec of targets) {
    const user = await prisma.user.findUnique({ where: { email: spec.email } });
    if (!user) continue;
    assertDemoOwnership(user, spec);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        provider: disable ? DEMO_PROVIDER_DISABLED : DEMO_PROVIDER_ACTIVE,
      },
    });

    if (disable) {
      await prisma.session.deleteMany({ where: { userId: user.id } });
    }
    updated.push(spec.username);
  }

  if (flags.json) {
    console.log(JSON.stringify({ command: disable ? "disable" : "enable", updated }));
    return;
  }
  console.log(
    `${disable ? "Disabled" : "Enabled"} ${updated.length} demo account(s)${updated.length ? `: ${updated.join(", ")}` : ""}.`
  );
}

async function cmdResetPassword(prisma, flags) {
  if (!flags.account && !flags.all) {
    throw new Error("Specify --account <ksai-demo-0X> or --all to reset passwords explicitly.");
  }
  const targets = selectTargetAccounts(flags);
  const rotated = [];

  for (const spec of targets) {
    const user = await prisma.user.findUnique({ where: { email: spec.email } });
    if (!user) continue;
    assertDemoOwnership(user, spec);

    const plainPassword = generateDemoPassword(24);
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      const credAccount = await tx.account.findFirst({
        where: { userId: user.id, providerId: "credential" },
      });
      if (credAccount) {
        await tx.account.update({
          where: { id: credAccount.id },
          data: { password: passwordHash },
        });
      } else {
        await tx.account.create({
          data: {
            userId: user.id,
            accountId: user.id,
            providerId: "credential",
            password: passwordHash,
          },
        });
      }

      // Revoke all existing sessions so old password holders are logged out immediately
      await tx.session.deleteMany({ where: { userId: user.id } });
    });

    rotated.push({
      username: spec.username,
      email: spec.email,
      role: user.role,
      password: plainPassword,
    });
  }

  if (flags.json) {
    console.log(JSON.stringify({ command: "reset-password", rotatedCount: rotated.length, credentials: rotated }));
    return;
  }

  if (rotated.length > 0 && flags.output) {
    writeCredentialReportIfRequested(flags.output, rotated);
    console.log(
      `One-time rotated credential report written to: ${flags.output} (plaintext omitted from stdout for safety).`
    );
  } else {
    printOnceTable(rotated, "ROTATED DEMO CREDENTIALS");
  }
}

async function cmdDelete(prisma, flags) {
  if (!flags.confirmDemoOnly) {
    throw new Error("Refusing delete without explicit --confirm-demo-only flag.");
  }
  const targets = selectTargetAccounts(flags);
  const deleted = [];

  for (const spec of targets) {
    const user = await prisma.user.findUnique({ where: { email: spec.email } });
    if (!user) continue;
    assertDemoOwnership(user, spec);
    await prisma.user.delete({ where: { id: user.id } });
    deleted.push(spec.username);
  }

  if (flags.json) {
    console.log(JSON.stringify({ command: "delete", deleted }));
    return;
  }
  console.log(`Deleted ${deleted.length} demo account(s)${deleted.length ? `: ${deleted.join(", ")}` : ""}.`);
}

async function main() {
  const { command, flags } = parseArgs(process.argv);
  assertSafeEnvironment(command, flags);
  if (flags.output) {
    assertNotInsideTrackedRepoPath(flags.output);
  }

  const prisma = new PrismaClient();
  try {
    if (command === "create") {
      await cmdCreate(prisma, flags);
    } else if (command === "status") {
      await cmdStatus(prisma, flags);
    } else if (command === "disable") {
      await cmdSetDisabled(prisma, flags, true);
    } else if (command === "enable") {
      await cmdSetDisabled(prisma, flags, false);
    } else if (command === "reset-password") {
      await cmdResetPassword(prisma, flags);
    } else if (command === "delete") {
      await cmdDelete(prisma, flags);
    } else {
      throw new Error(`Unknown command '${command}'. Use create | status | disable | enable | reset-password | delete.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("DEMO_ACCOUNT_CLI_ERROR:", err.message);
  process.exit(1);
});
