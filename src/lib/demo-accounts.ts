/**
 * Canonical Secure 5-User Demo Account Specification & Helpers.
 * Single source of truth lives in ./demo-accounts.json (shared with scripts/manage-demo-accounts.mjs).
 * Zero plaintext passwords are stored anywhere in source code.
 * Reuses KnowledgeStream AI's existing Better Auth / Prisma User roles & scoping.
 */
import crypto from "crypto";
import demoConfig from "./demo-accounts.json" with { type: "json" };

export interface DemoAccountSpec {
  username: string;
  email: string;
  displayName: string;
  role: "Student" | "FACULTY";
  normalizedRole: "STUDENT" | "FACULTY";
  description: string;
}

export const DEMO_COLLEGE = demoConfig.college as {
  readonly name: string;
  readonly code: string;
  readonly location: string;
};

export const DEMO_DEPARTMENT = demoConfig.department as {
  readonly name: string;
  readonly code: string;
};

export const DEMO_PROVIDER_ACTIVE: string = demoConfig.providerActive;
export const DEMO_PROVIDER_DISABLED: string = demoConfig.providerDisabled;

/**
 * Reserved internal `.test` identities (RFC 2606) using existing least-privilege roles.
 * NOTE: There is no separate "Instructor" or "Viewer" role in `src/lib/roles.ts`;
 * `FACULTY` is the platform's teaching role (strictly scoped to KSAI-DEMO / DEMO-QA),
 * and `Student` is the lowest-privilege role.
 */
export const DEMO_ACCOUNTS: readonly DemoAccountSpec[] =
  demoConfig.accounts as unknown as readonly DemoAccountSpec[];

const DEMO_EMAIL_SET = new Set(DEMO_ACCOUNTS.map((a) => a.email.toLowerCase()));
const DEMO_USERNAME_MAP = new Map(DEMO_ACCOUNTS.map((a) => [a.username.toLowerCase(), a]));

export function isDemoAccountEmail(email?: string | null): boolean {
  if (!email) return false;
  return DEMO_EMAIL_SET.has(email.toLowerCase().trim());
}

export function isDemoAccountDisabled(user?: { provider?: string | null } | null): boolean {
  return Boolean(user && user.provider === DEMO_PROVIDER_DISABLED);
}

export function getDemoAccountByUsername(username?: string | null): DemoAccountSpec | undefined {
  if (!username) return undefined;
  return DEMO_USERNAME_MAP.get(username.toLowerCase().trim());
}

/**
 * Generates a cryptographically secure, high-entropy password meeting strong complexity rules.
 * Guaranteed to contain uppercase, lowercase, digits, and safe symbols.
 */
export function generateDemoPassword(length: number = 24): string {
  const safeLen = Math.max(20, length);
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^*_-+=";
  const all = upper + lower + digits + symbols;

  const chars: string[] = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  while (chars.length < safeLen) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  // Fisher-Yates shuffle using crypto.randomInt
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}
