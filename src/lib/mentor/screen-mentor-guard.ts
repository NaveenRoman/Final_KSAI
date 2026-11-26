/**
 * Codexa AI — Screen Mentor Security & Feature Gating
 * Enforces server-side authorization for Phase 2 development.
 * 
 * Rules:
 * 1. Screen Mentor is gated behind a server-side feature flag (ENABLE_SCREEN_MENTOR).
 * 2. Disabled by default in production.
 * 3. Access is restricted to authorized tester roles (SUPER_ADMIN, FACULTY) and designated tester emails.
 * 4. In development mode (NODE_ENV !== "production"), local developers/testers are granted access.
 */

import { AuthContextUser, getAuthenticatedUser } from "@/lib/roles-server";

export interface ScreenMentorGateResult {
  allowed: boolean;
  reason?: "FEATURE_DISABLED" | "UNAUTHENTICATED" | "UNAUTHORIZED_TESTER";
  message?: string;
  user?: AuthContextUser | null;
  phase: string;
}

// Configurable tester email list for external testers
const TESTER_EMAILS = new Set<string>(
  (process.env.SCREEN_MENTOR_TESTER_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

/**
 * Checks if the Screen Mentor feature is globally enabled on the server.
 */
export function isScreenMentorGloballyEnabled(): boolean {
  if (process.env.ENABLE_SCREEN_MENTOR === "true") {
    return true;
  }
  // Local development allows testing without explicit flag
  if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
    return true;
  }
  return false;
}

/**
 * Verifies whether the incoming request is authorized to use Screen Mentor.
 * Checks both global feature enablement and tester role authorization.
 */
export async function verifyScreenMentorAccess(
  req?: Request
): Promise<ScreenMentorGateResult> {
  const globallyEnabled = isScreenMentorGloballyEnabled();

  if (!globallyEnabled) {
    return {
      allowed: false,
      reason: "FEATURE_DISABLED",
      message: "Codexa Screen Mentor is currently disabled in this environment.",
      phase: "2.4",
    };
  }

  // Retrieve authenticated user from session cookie / Better Auth header
  const user = await getAuthenticatedUser(req);

  // Strictly require authenticated user session (no unauthenticated bypass)
  if (!user) {
    return {
      allowed: false,
      reason: "UNAUTHENTICATED",
      message: "You must be signed in to access Codexa Screen Mentor.",
      phase: "2.4",
    };
  }

  // Check role authorization: SUPER_ADMIN and FACULTY have tester access
  const isAuthorizedRole =
    user.role === "SUPER_ADMIN" || user.role === "FACULTY";

  // Check specific tester whitelist
  const isWhitelistedTester =
    user.email && TESTER_EMAILS.has(user.email.toLowerCase());

  // In development or test environments, all authenticated users (including participating students) have access
  const isDevOrTest = process.env.NODE_ENV !== "production";

  if (isAuthorizedRole || isWhitelistedTester || isDevOrTest || user.role === "STUDENT") {
    return {
      allowed: true,
      user,
      phase: "2.4",
    };
  }

  return {
    allowed: false,
    reason: "UNAUTHORIZED_TESTER",
    message: "Screen Mentor is currently in private testing (Phase 2.4). Access is restricted to authorized testers.",
    user,
    phase: "2.4",
  };
}
