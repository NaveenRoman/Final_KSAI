/**
 * KnowledgeStream AI — Secure 5-User Demo Account Manager CLI
 *
 * Usage:
 *   node scripts/manage-demo-accounts.mjs <command> [options]
 *
 * Commands (explicit command required):
 *   create         [--account <id> | --all] [--output <path>] [--allow-production] [--json]
 *   status         [--json]
 *   disable        (--account <id> | --all) [--allow-production] [--json]
 *   enable         (--account <id> | --all) [--allow-production] [--json]
 *   reset-password (--account <id> | --all) [--output <path>] [--allow-production] [--json]
 *   delete         --confirm-demo-only (--account <id> | --all) [--allow-production] [--json]
 *
 * Cleanup / Rollback:
 *   1. Disable immediately:  node scripts/manage-demo-accounts.mjs disable --all
 *   2. Delete all 5 users:   node scripts/manage-demo-accounts.mjs delete --confirm-demo-only --all
 *   3. Optional tenant cleanup (only after confirming 0 users remain under KSAI-DEMO / DEMO-QA):
 *        DELETE FROM "Department" WHERE code = 'DEMO-QA'
 *          AND "collegeId" IN (SELECT id FROM "College" WHERE code = 'KSAI-DEMO');
 *        DELETE FROM "College" WHERE code = 'KSAI-DEMO';
 *   4. Delete any generated demo-credentials* report immediately after distributing passwords.
 *      Note: On Windows NTFS, Node's mode 0o600 is ignored; store credential reports only in
 *      user-restricted directories and delete them right after secure distribution.
 *
 * Security Guarantees:
 * - Single source of truth: src/lib/demo-accounts.json (shared with src/lib/demo-accounts.ts).
 * - Zero hardcoded passwords anywhere in source code or DB seed files.
 * - Uses crypto.randomInt() for unique 24-character passwords per account.
 * - Hashes passwords with bcryptjs (cost 10) matching src/lib/auth.ts.
 * - Strictly allowlists the 5 reserved @example.test demo identities and verifies managed provider.
 * - Resolves DATABASE_URL and DIRECT_URL across process.env, .env.local, and .env BEFORE Prisma init.
 * - Fails closed on ambiguous/unreadable environment config or remote PostgreSQL without --allow-production.
 * - Never grants paid Subscription or fake PaymentOrder records.
 * - Never echoes plaintext passwords to stdout (table or --json) when --output is provided.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);

const configPath = path.join(repoRoot, "src/lib/demo-accounts.json");
const demoConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));

const DEMO_COLLEGE = demoConfig.college;
const DEMO_DEPARTMENT = demoConfig.department;
const DEMO_PROVIDER_ACTIVE = demoConfig.providerActive;
const DEMO_PROVIDER_DISABLED = demoConfig.providerDisabled;
const DEMO_ACCOUNTS = demoConfig.accounts;
const DEMO_EMAIL_ALLOWLIST = new Set(DEMO_ACCOUNTS.map((a) => a.email));

const VALID_COMMANDS = new Set([
  "create",
  "status",
  "disable",
  "enable",
  "reset-password",
  "delete",
]);

function printUsage(stream = console.log) {
  stream(
    [
      "Usage: node scripts/manage-demo-accounts.mjs <command> [options]",
      "",
      "Commands:",
      "  create         [--account <id> | --all] [--output <path>] [--allow-production] [--json]",
      "  status         [--json]",
      "  disable        (--account <id> | --all) [--allow-production] [--json]",
      "  enable         (--account <id> | --all) [--allow-production] [--json]",
      "  reset-password (--account <id> | --all) [--output <path>] [--allow-production] [--json]",
      "  delete         --confirm-demo-only (--account <id> | --all) [--allow-production] [--json]",
      "",
      "Options:",
      "  --account <username|email>  Target a single allowlisted account (ksai-demo-01..05)",
      "  --all                       Explicitly target all 5 allowlisted demo accounts",
      "  --output <path>             Write credentials once (0o600 on POSIX); suppresses stdout plaintext",
      "  --allow-production          Required for mutations in production or remote PostgreSQL",
      "  --confirm-demo-only         Required for delete",
      "  --json                      Emit JSON output",
      "  -h, --help                  Show this help and exit without touching any database",
    ].join("\n")
  );
}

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
  if (args.length === 0) {
    throw new Error("An explicit command is required. Run with --help to see usage.");
  }
  if (args.includes("--help") || args.includes("-h")) {
    return { command: "help", flags: {} };
  }

  const command = args[0];
  if (!command || command.startsWith("--") || !VALID_COMMANDS.has(command)) {
    throw new Error(
      `Invalid or missing command '${command || ""}'. Use create | status | disable | enable | reset-password | delete.`
    );
  }

  const flags = {
    account: null,
    all: false,
    output: null,
    allowProduction: false,
    confirmDemoOnly: false,
    json: false,
  };

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--account") {
      const val = args[i + 1];
      if (!val || val.startsWith("--")) {
        throw new Error("Missing value for --account. Expected ksai-demo-01..05 or its @example.test email.");
      }
      flags.account = val.toLowerCase().trim();
      i++;
    } else if (arg === "--all") {
      flags.all = true;
    } else if (arg === "--output") {
      const val = args[i + 1];
      if (!val || val.startsWith("--")) {
        throw new Error("Missing value for --output. Expected a file path.");
      }
      flags.output = path.resolve(val);
      i++;
    } else if (arg === "--allow-production") {
      flags.allowProduction = true;
    } else if (arg === "--confirm-demo-only") {
      flags.confirmDemoOnly = true;
    } else if (arg === "--json") {
      flags.json = true;
    } else {
      throw new Error(`Unknown flag or argument '${arg}'. Run with --help to see usage.`);
    }
  }

  if (flags.account && flags.all) {
    throw new Error("Specify either --account <id> or --all, not both.");
  }

  if (
    (command === "disable" ||
      command === "enable" ||
      command === "reset-password" ||
      command === "delete") &&
    !flags.account &&
    !flags.all
  ) {
    throw new Error(`Command '${command}' requires explicit --account <ksai-demo-0X> or --all.`);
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

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, "utf8");
  const out = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const key = match[1];
    let val = match[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1);
    } else {
      const hashIdx = val.indexOf(" #");
      if (hashIdx !== -1) val = val.slice(0, hashIdx).trim();
    }
    out[key] = val;
  }
  return out;
}

function resolveEffectiveDbEnv() {
  let dotenvVars = {};
  let dotenvLocalVars = {};
  try {
    dotenvVars = parseEnvFile(path.join(repoRoot, ".env"));
    dotenvLocalVars = parseEnvFile(path.join(repoRoot, ".env.local"));
  } catch (err) {
    throw new Error(`Safety guard (fail-closed): unable to read .env/.env.local (${err.code || "IO_ERROR"}).`);
  }

  // Precedence mirrors Next.js / Prisma: process.env > .env.local > .env
  const pick = (key) => {
    if (Object.prototype.hasOwnProperty.call(process.env, key) && process.env[key] !== undefined && process.env[key] !== "") {
      return process.env[key];
    }
    if (Object.prototype.hasOwnProperty.call(dotenvLocalVars, key) && dotenvLocalVars[key] !== "") {
      return dotenvLocalVars[key];
    }
    if (Object.prototype.hasOwnProperty.call(dotenvVars, key) && dotenvVars[key] !== "") {
      return dotenvVars[key];
    }
    return "";
  };

  return {
    databaseUrl: pick("DATABASE_URL"),
    directUrl: pick("DIRECT_URL"),
    vercelEnv: pick("VERCEL_ENV"),
    nodeEnv: pick("NODE_ENV"),
  };
}

function classifyDbUrl(url) {
  if (!url) return "unset";
  if (url.startsWith("file:")) return "sqlite-local";
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    try {
      const parsed = new URL(url);
      const host = (parsed.hostname || "").toLowerCase();
      if (!host) return "ambiguous";
      return host === "localhost" || host === "127.0.0.1" || host === "::1"
        ? "postgres-local"
        : "postgres-remote";
    } catch {
      return "ambiguous";
    }
  }
  return "ambiguous";
}

function assertSafeEnvironment(command, flags) {
  if (command === "status") return;

  const env = resolveEffectiveDbEnv();
  const dbClass = classifyDbUrl(env.databaseUrl);
  const directClass = classifyDbUrl(env.directUrl);

  if (dbClass === "ambiguous" || directClass === "ambiguous") {
    throw new Error(
      "Safety guard (fail-closed): DATABASE_URL or DIRECT_URL is malformed or unrecognized. Refusing mutation."
    );
  }

  const isProdFlag = env.vercelEnv === "production" || env.nodeEnv === "production";
  const isRemoteDb = dbClass === "postgres-remote" || directClass === "postgres-remote";

  if (isProdFlag || isRemoteDb) {
    if (!flags.allowProduction) {
      throw new Error(
        "Safety guard: refusing to mutate demo accounts against a production or remote PostgreSQL environment (detected from process.env/.env/.env.local) without explicit --allow-production flag."
      );
    }
  }

  // If neither DATABASE_URL nor DIRECT_URL resolved anywhere, fail closed for mutations
  if (dbClass === "unset" && directClass === "unset") {
    throw new Error(
      "Safety guard (fail-closed): DATABASE_URL is unset in process.env, .env.local, and .env. Refusing ambiguous mutation."
    );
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

function assertNoSymlinkOnPath(targetPath) {
  let current = path.resolve(targetPath);
  while (true) {
    let stat = null;
    try {
      stat = fs.lstatSync(current);
    } catch (err) {
      if (err && err.code !== "ENOENT") {
        throw new Error(`Safety guard: unable to inspect --output path (${err.code}).`);
      }
    }
    if (stat && stat.isSymbolicLink()) {
      throw new Error(
        `Safety guard: refusing --output path that traverses or targets a symbolic link.`
      );
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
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
  assertNoSymlinkOnPath(outPath);
  const realRepo = fs.realpathSync(repoRoot);
  const realOut = resolveRealCandidate(outPath);
  const rel = path.relative(realRepo, realOut);
  const baseLower = path.basename(realOut).toLowerCase();
  const isInsideRepo = rel && !rel.startsWith("..") && !path.isAbsolute(rel);
  if (isInsideRepo && !baseLower.startsWith("demo-credentials") && !baseLower.startsWith("demo_credentials")) {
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

function windowsAclNotice() {
  return process.platform === "win32"
    ? " Note: on Windows NTFS, file mode 0o600 is ignored; ensure the folder ACL is restricted and delete the file after distribution."
    : "";
}

async function cmdCreate(prisma, bcrypt, flags) {
  // Validate target allowlist BEFORE creating or upserting the demo tenant
  const targets = selectTargetAccounts(flags);
  const createdCredentials = [];
  const skipped = [];
  let demoTenant = null;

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

    if (!demoTenant) {
      demoTenant = await ensureDemoTenant(prisma);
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
          college: demoTenant.college.name,
          department: demoTenant.department.name,
          collegeId: demoTenant.college.id,
          departmentId: demoTenant.department.id,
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

  if (createdCredentials.length > 0 && flags.output) {
    writeCredentialReportIfRequested(flags.output, createdCredentials);
  }

  if (flags.json) {
    console.log(
      JSON.stringify(
        flags.output
          ? {
              command: "create",
              createdCount: createdCredentials.length,
              skippedCount: skipped.length,
              skipped,
              credentialsOmitted: true,
              credentialsWrittenTo: createdCredentials.length > 0 ? flags.output : null,
            }
          : {
              command: "create",
              createdCount: createdCredentials.length,
              skippedCount: skipped.length,
              skipped,
              credentials: createdCredentials,
            }
      )
    );
    return;
  }

  if (createdCredentials.length > 0 && flags.output) {
    console.log(
      `One-time credential report written to: ${flags.output} (plaintext omitted from stdout).${windowsAclNotice()}`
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

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          provider: disable ? DEMO_PROVIDER_DISABLED : DEMO_PROVIDER_ACTIVE,
        },
      });

      if (disable) {
        await tx.session.deleteMany({ where: { userId: user.id } });
      }
    });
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

async function cmdResetPassword(prisma, bcrypt, flags) {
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

  if (rotated.length > 0 && flags.output) {
    writeCredentialReportIfRequested(flags.output, rotated);
  }

  if (flags.json) {
    console.log(
      JSON.stringify(
        flags.output
          ? {
              command: "reset-password",
              rotatedCount: rotated.length,
              credentialsOmitted: true,
              credentialsWrittenTo: rotated.length > 0 ? flags.output : null,
            }
          : {
              command: "reset-password",
              rotatedCount: rotated.length,
              credentials: rotated,
            }
      )
    );
    return;
  }

  if (rotated.length > 0 && flags.output) {
    console.log(
      `One-time rotated credential report written to: ${flags.output} (plaintext omitted from stdout).${windowsAclNotice()}`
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
  if (flags.all) {
    console.log(
      "Note: Sandbox tenant rows (KSAI-DEMO / DEMO-QA) are preserved. See header comment for optional SQL tenant cleanup after verifying 0 users remain."
    );
  }
}

async function main() {
  const { command, flags } = parseArgs(process.argv);
  if (command === "help") {
    printUsage();
    return;
  }

  assertSafeEnvironment(command, flags);
  if (flags.output) {
    assertNotInsideTrackedRepoPath(flags.output);
  }

  // Lazy-load DB/crypto deps only after CLI and environment guards pass
  const bcrypt = require("bcryptjs");
  const { PrismaClient } = require(path.join(repoRoot, "src/generated/client"));

  const prisma = new PrismaClient();
  try {
    if (command === "create") {
      await cmdCreate(prisma, bcrypt, flags);
    } else if (command === "status") {
      await cmdStatus(prisma, flags);
    } else if (command === "disable") {
      await cmdSetDisabled(prisma, flags, true);
    } else if (command === "enable") {
      await cmdSetDisabled(prisma, flags, false);
    } else if (command === "reset-password") {
      await cmdResetPassword(prisma, bcrypt, flags);
    } else if (command === "delete") {
      await cmdDelete(prisma, flags);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("DEMO_ACCOUNT_CLI_ERROR:", err.message);
  process.exit(1);
});
