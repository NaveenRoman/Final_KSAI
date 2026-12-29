/**
 * In-memory sliding-window login rate limiter.
 * Protects /api/auth/login against credential stuffing and brute-force attacks
 * with zero external infrastructure dependencies.
 */

export const MAX_LOGIN_FAILURES_PER_EMAIL = 8;
export const MAX_LOGIN_FAILURES_PER_IP = 25;
export const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_TRACKED_KEYS = 5000;

const emailFailures = new Map<string, number[]>();
const ipFailures = new Map<string, number[]>();

function pruneWindow(timestamps: number[], now: number): number[] {
  const cutoff = now - LOGIN_RATE_LIMIT_WINDOW_MS;
  return timestamps.filter((t) => t > cutoff);
}

function enforceBoundedSize(map: Map<string, number[]>): void {
  if (map.size <= MAX_TRACKED_KEYS) return;
  const overflow = map.size - MAX_TRACKED_KEYS;
  let removed = 0;
  for (const key of map.keys()) {
    map.delete(key);
    removed++;
    if (removed >= overflow) break;
  }
}

export function extractClientIp(req: Request): string {
  const vercelFwd = req.headers.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    const first = vercelFwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return "local";
}

export function checkLoginRateLimit(
  ip: string,
  email: string,
  now: number = Date.now()
): { allowed: boolean; retryAfterSeconds: number; scope?: "email" | "ip" } {
  const cleanEmail = (email || "").toLowerCase().trim();
  const cleanIp = (ip || "local").trim();

  if (cleanEmail) {
    const existingEmail = emailFailures.get(cleanEmail);
    if (existingEmail) {
      const recentEmail = pruneWindow(existingEmail, now);
      if (recentEmail.length === 0) {
        emailFailures.delete(cleanEmail);
      } else {
        emailFailures.set(cleanEmail, recentEmail);
        if (recentEmail.length >= MAX_LOGIN_FAILURES_PER_EMAIL) {
          const oldest = recentEmail[0];
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((oldest + LOGIN_RATE_LIMIT_WINDOW_MS - now) / 1000)
          );
          return { allowed: false, retryAfterSeconds, scope: "email" };
        }
      }
    }
  }

  if (cleanIp && cleanIp !== "local") {
    const existingIp = ipFailures.get(cleanIp);
    if (existingIp) {
      const recentIp = pruneWindow(existingIp, now);
      if (recentIp.length === 0) {
        ipFailures.delete(cleanIp);
      } else {
        ipFailures.set(cleanIp, recentIp);
        if (recentIp.length >= MAX_LOGIN_FAILURES_PER_IP) {
          const oldest = recentIp[0];
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((oldest + LOGIN_RATE_LIMIT_WINDOW_MS - now) / 1000)
          );
          return { allowed: false, retryAfterSeconds, scope: "ip" };
        }
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(
  ip: string,
  email: string,
  now: number = Date.now()
): void {
  const cleanEmail = (email || "").toLowerCase().trim();
  const cleanIp = (ip || "local").trim();

  if (cleanEmail) {
    const recentEmail = pruneWindow(emailFailures.get(cleanEmail) || [], now);
    recentEmail.push(now);
    emailFailures.set(cleanEmail, recentEmail);
    enforceBoundedSize(emailFailures);
  }

  if (cleanIp && cleanIp !== "local") {
    const recentIp = pruneWindow(ipFailures.get(cleanIp) || [], now);
    recentIp.push(now);
    ipFailures.set(cleanIp, recentIp);
    enforceBoundedSize(ipFailures);
  }
}

export function clearLoginFailures(ip: string, email: string): void {
  const cleanEmail = (email || "").toLowerCase().trim();
  if (cleanEmail) emailFailures.delete(cleanEmail);
  // Keep IP counter partially intact? Clearing email prevents locking out a valid user after typos.
  void ip;
}

export function _resetLoginRateLimits(): void {
  emailFailures.clear();
  ipFailures.clear();
}

export function _getRateLimitMapSizes(): { emails: number; ips: number } {
  return { emails: emailFailures.size, ips: ipFailures.size };
}
