/**
 * Canonical Secure 5-User Demo Account Specification & Helpers.
 * Zero plaintext passwords are stored anywhere in source code.
 * Reuses KnowledgeStream AI's existing Better Auth / Prisma User roles & scoping.
 */
import crypto from "crypto";

export interface DemoAccountSpec {
  username: string;
  email: string;
  displayName: string;
  role: "Student" | "FACULTY";
  normalizedRole: "STUDENT" | "FACULTY";
  description: string;
}

export const DEMO_COLLEGE = {
  name: "KnowledgeStream AI Demo Sandbox",
  code: "KSAI-DEMO",
  location: "Internal Testing Environment",
} as const;

export const DEMO_DEPARTMENT = {
  name: "Demo QA Testing",
  code: "DEMO-QA",
} as const;

export const DEMO_PROVIDER_ACTIVE = "DEMO_CREDENTIALS";
export const DEMO_PROVIDER_DISABLED = "DEMO_DISABLED";

/**
 * Reserved internal `.test` identities (RFC 2606) using existing least-privilege roles.
 * NOTE: There is no separate "Instructor" or "Viewer" role in `src/lib/roles.ts`;
 * `FACULTY` is the platform's teaching role (strictly scoped to KSAI-DEMO / DEMO-QA),
 * and `Student` is the lowest-privilege role.
 */
export const DEMO_ACCOUNTS: readonly DemoAccountSpec[] = [
  {
    username: "ksai-demo-01",
    email: "ksai-demo-01@example.test",
    displayName: "Demo Tester 01 (Student)",
    role: "Student",
    normalizedRole: "STUDENT",
    description: "Student QA account #1 (least privilege, no paid subscription)",
  },
  {
    username: "ksai-demo-02",
    email: "ksai-demo-02@example.test",
    displayName: "Demo Tester 02 (Student)",
    role: "Student",
    normalizedRole: "STUDENT",
    description: "Student QA account #2 (least privilege, no paid subscription)",
  },
  {
    username: "ksai-demo-03",
    email: "ksai-demo-03@example.test",
    displayName: "Demo Tester 03 (Student)",
    role: "Student",
    normalizedRole: "STUDENT",
    description: "Student QA account #3 (least privilege, no paid subscription)",
  },
  {
    username: "ksai-demo-04",
    email: "ksai-demo-04@example.test",
    displayName: "Demo Tester 04 (Faculty)",
    role: "FACULTY",
    normalizedRole: "FACULTY",
    description: "Faculty QA account #4 (scoped strictly to isolated KSAI-DEMO/DEMO-QA cohort)",
  },
  {
    username: "ksai-demo-05",
    email: "ksai-demo-05@example.test",
    displayName: "Demo Tester 05 (Student)",
    role: "Student",
    normalizedRole: "STUDENT",
    description: "Lowest-privilege QA account #5 (Student, no paid subscription)",
  },
] as const;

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
