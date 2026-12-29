/**
 * Authoritative Server-Side Demo QA Entitlement Helper.
 *
 * Grants free QA sandbox course & Pro-feature access ONLY to verified, active
 * demo accounts strictly isolated inside the `KSAI-DEMO` / `DEMO-QA` tenant —
 * WITHOUT creating fake paid Subscription or PaymentOrder records.
 *
 * ALL four conditions must hold simultaneously (fails closed otherwise):
 *   1. Email is in the reserved 5-account allowlist (ksai-demo-01..05@example.test).
 *   2. Provider is exactly `DEMO_CREDENTIALS` (never `DEMO_DISABLED`, `CREDENTIALS`, or `GOOGLE`).
 *   3. `emailVerified === true`.
 *   4. `collegeId` and `departmentId` match the `KSAI-DEMO` college and `DEMO-QA` department.
 */
import { db } from "@/lib/db";
import {
  DEMO_COLLEGE,
  DEMO_DEPARTMENT,
  DEMO_PROVIDER_ACTIVE,
  isDemoAccountEmail,
} from "@/lib/demo-accounts";

export interface DemoEntitlementCandidate {
  id?: string | null;
  email?: string | null;
  provider?: string | null;
  emailVerified?: boolean | null;
  collegeId?: string | null;
  departmentId?: string | null;
}

interface CachedTenantIds {
  collegeId: string;
  departmentId: string;
}

let cachedTenantIds: CachedTenantIds | null = null;

async function getDemoTenantIds(): Promise<CachedTenantIds | null> {
  if (cachedTenantIds) return cachedTenantIds;

  const college = await db.college.findUnique({
    where: { code: DEMO_COLLEGE.code },
    select: { id: true },
  });
  if (!college) return null;

  const department = await db.department.findUnique({
    where: {
      collegeId_code: {
        collegeId: college.id,
        code: DEMO_DEPARTMENT.code,
      },
    },
    select: { id: true },
  });
  if (!department) return null;

  cachedTenantIds = {
    collegeId: college.id,
    departmentId: department.id,
  };
  return cachedTenantIds;
}

/**
 * Checks whether an already-loaded DB user record qualifies for demo-only QA access.
 * Ordinary users fail fast on condition #1 with zero extra database queries.
 */
export async function isActiveDemoQaUserRecord(
  user: DemoEntitlementCandidate | null | undefined
): Promise<boolean> {
  if (!user) return false;
  if (!isDemoAccountEmail(user.email)) return false;
  if (user.provider !== DEMO_PROVIDER_ACTIVE) return false;
  if (user.emailVerified !== true) return false;
  if (!user.collegeId || !user.departmentId) return false;

  const tenant = await getDemoTenantIds();
  if (!tenant) return false;

  if (user.collegeId === tenant.collegeId && user.departmentId === tenant.departmentId) {
    return true;
  }

  // Re-check once in case the tenant was recreated after a DB reset
  cachedTenantIds = null;
  const freshTenant = await getDemoTenantIds();
  if (!freshTenant) return false;

  return user.collegeId === freshTenant.collegeId && user.departmentId === freshTenant.departmentId;
}

/**
 * Loads the authoritative user row from the database and evaluates demo QA entitlement.
 */
export async function isActiveDemoQaUser(userId?: string | null): Promise<boolean> {
  if (!userId) return false;

  const user = await db.user.findUnique({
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

  return isActiveDemoQaUserRecord(user);
}

/**
 * Test helper: resets the cached immutable demo tenant IDs.
 */
export function _resetDemoTenantCache(): void {
  cachedTenantIds = null;
}
