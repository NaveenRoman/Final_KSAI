"use client";

/**
 * Shared client-side request deduplication and short-TTL state store.
 *
 * - Coalesces concurrent identical GET requests across mounted components
 *   (e.g., LeftSidebar, TopNavbar, MobileNavigationDrawer, and active page).
 * - Enforces strict user isolation: switching or clearing the active user ID
 *   immediately purges all user-scoped cached entries.
 */

export interface AuthMeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  country?: string | null;
  college?: string | null;
  department?: string | null;
  currentYear?: string | null;
  phone?: string | null;
  image?: string | null;
  xp?: number;
  level?: number;
  levelProgressXp?: number;
  targetXp?: number;
  provider?: string;
  googleId?: string | null;
  emailVerified?: boolean;
}

export interface SubscriptionStatusData {
  hasActiveSubscription: boolean;
  plan: "BASIC" | "PRO" | null;
  isAdmin?: boolean;
  subscription?: {
    daysRemaining: number;
    endDate: string;
    [key: string]: unknown;
  } | null;
  features?: string[];
  [key: string]: unknown;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  userId?: string | null;
}

export interface CatalogCourse {
  id: string;
  title: string;
  description: string;
  language: string;
  price: number;
  level: string;
  category: string;
  thumbnail: string;
  duration: string;
  lessons: number;
  rating: number;
  instructor: string;
  chapters?: Array<{
    id: string;
    courseId?: string;
    title: string;
    orderNumber: number;
    explanation?: string;
  }>;
  [key: string]: unknown;
}

export interface MyCoursesResponse {
  success?: boolean;
  enrollments?: Array<{
    id: string;
    courseId: string;
    [key: string]: unknown;
  }>;
  subscription?: Record<string, unknown> | null;
  error?: string;
}

export interface DashboardPayload {
  success?: boolean;
  error?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    image?: string | null;
    xp?: number;
    level?: number;
    levelProgressXp?: number;
    targetXp?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

let activeUserId: string | null = null;
let authMeCache: CacheEntry<AuthMeUser | null> | null = null;
let authMeInFlight: Promise<{ status: number; user: AuthMeUser | null }> | null = null;

let subCache: CacheEntry<SubscriptionStatusData> | null = null;
let subInFlight: Promise<SubscriptionStatusData> | null = null;

let coursesCache: CacheEntry<CatalogCourse[]> | null = null;
let coursesInFlight: Promise<CatalogCourse[]> | null = null;

const myCoursesCache = new Map<string, CacheEntry<MyCoursesResponse>>();
const myCoursesInFlight = new Map<string, Promise<MyCoursesResponse>>();

let dashboardCache: CacheEntry<DashboardPayload> | null = null;
let dashboardInFlight: Promise<{ status: number; data: DashboardPayload | null }> | null = null;

const AUTH_TTL_MS = 30_000;
const SUB_TTL_MS = 30_000;
const COURSES_TTL_MS = 60_000;
const MY_COURSES_TTL_MS = 20_000;
const DASHBOARD_TTL_MS = 15_000;

function ensureUserScope(userId: string | null | undefined) {
  const normalized = userId || null;
  if (activeUserId && normalized && activeUserId !== normalized) {
    subCache = null;
    subInFlight = null;
    myCoursesCache.clear();
    myCoursesInFlight.clear();
    dashboardCache = null;
    dashboardInFlight = null;
  }
  if (normalized) {
    activeUserId = normalized;
  }
}

export function clearAppClientStore(): void {
  activeUserId = null;
  authMeCache = null;
  authMeInFlight = null;
  subCache = null;
  subInFlight = null;
  myCoursesCache.clear();
  myCoursesInFlight.clear();
  dashboardCache = null;
  dashboardInFlight = null;
}

export function invalidateAppClientStore(
  slices?: Array<"authMe" | "subscription" | "courses" | "myCourses" | "dashboard">
): void {
  if (!slices || slices.length === 0) {
    clearAppClientStore();
    coursesCache = null;
    coursesInFlight = null;
    return;
  }
  for (const s of slices) {
    if (s === "authMe") {
      authMeCache = null;
      authMeInFlight = null;
    } else if (s === "subscription") {
      subCache = null;
      subInFlight = null;
    } else if (s === "courses") {
      coursesCache = null;
      coursesInFlight = null;
    } else if (s === "myCourses") {
      myCoursesCache.clear();
      myCoursesInFlight.clear();
    } else if (s === "dashboard") {
      dashboardCache = null;
      dashboardInFlight = null;
    }
  }
}

export function seedAuthMeUser(user: AuthMeUser | null): void {
  if (!user) {
    clearAppClientStore();
    return;
  }
  ensureUserScope(user.id);
  authMeCache = {
    value: user,
    expiresAt: Date.now() + AUTH_TTL_MS,
    userId: user.id,
  };
}

export function getSnapshotAuthMe(): AuthMeUser | null {
  if (authMeCache && authMeCache.expiresAt > Date.now()) {
    return authMeCache.value;
  }
  return null;
}

export function getSnapshotSubscription(): SubscriptionStatusData | null {
  if (subCache && subCache.expiresAt > Date.now()) {
    return subCache.value;
  }
  return null;
}

export function getSnapshotDashboard(): DashboardPayload | null {
  if (dashboardCache && dashboardCache.expiresAt > Date.now()) {
    return dashboardCache.value;
  }
  return null;
}

export async function getCachedAuthMe(
  force = false
): Promise<{ status: number; user: AuthMeUser | null }> {
  const now = Date.now();
  if (!force && authMeCache && authMeCache.expiresAt > now) {
    return { status: authMeCache.value ? 200 : 401, user: authMeCache.value };
  }
  if (!force && authMeInFlight) {
    return authMeInFlight;
  }

  authMeInFlight = (async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "same-origin" });
      if (res.status === 401 || !res.ok) {
        clearAppClientStore();
        return { status: res.status, user: null };
      }
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return { status: res.status, user: null };
      }
      const json = await res.json();
      const user = (json?.user as AuthMeUser | undefined) ?? null;
      if (user) {
        ensureUserScope(user.id);
        authMeCache = {
          value: user,
          expiresAt: Date.now() + AUTH_TTL_MS,
          userId: user.id,
        };
      } else {
        clearAppClientStore();
      }
      return { status: res.status, user };
    } catch {
      return { status: 0, user: null };
    } finally {
      authMeInFlight = null;
    }
  })();

  return authMeInFlight;
}

export async function getCachedSubscriptionStatus(
  force = false
): Promise<SubscriptionStatusData | null> {
  const now = Date.now();
  if (!force && subCache && subCache.expiresAt > now) {
    return subCache.value;
  }
  if (!force && subInFlight) {
    return subInFlight;
  }

  subInFlight = (async () => {
    try {
      const res = await fetch("/api/subscription/status", { credentials: "same-origin" });
      if (!res.ok) {
        return { hasActiveSubscription: false, plan: null, subscription: null, features: [] };
      }
      const data = (await res.json()) as SubscriptionStatusData;
      subCache = {
        value: data,
        expiresAt: Date.now() + SUB_TTL_MS,
        userId: activeUserId,
      };
      return data;
    } catch {
      return { hasActiveSubscription: false, plan: null, subscription: null, features: [] };
    } finally {
      subInFlight = null;
    }
  })();

  return subInFlight;
}

export async function getCachedCoursesCatalog(force = false): Promise<CatalogCourse[]> {
  const now = Date.now();
  if (!force && coursesCache && coursesCache.expiresAt > now) {
    return coursesCache.value;
  }
  if (!force && coursesInFlight) {
    return coursesInFlight;
  }

  coursesInFlight = (async () => {
    try {
      const res = await fetch("/api/courses");
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : data?.success && Array.isArray(data.courses)
        ? data.courses
        : [];
      coursesCache = {
        value: list,
        expiresAt: Date.now() + COURSES_TTL_MS,
      };
      return list;
    } catch {
      return [];
    } finally {
      coursesInFlight = null;
    }
  })();

  return coursesInFlight;
}

export async function getCachedMyCourses(email: string, force = false): Promise<MyCoursesResponse> {
  const key = email.toLowerCase().trim();
  const now = Date.now();
  const cached = myCoursesCache.get(key);
  if (!force && cached && cached.expiresAt > now) {
    return cached.value;
  }
  const existing = myCoursesInFlight.get(key);
  if (!force && existing) {
    return existing;
  }

  const p = (async () => {
    try {
      const res = await fetch(`/api/courses/my-courses?email=${encodeURIComponent(key)}`, {
        credentials: "same-origin",
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        myCoursesCache.set(key, {
          value: data,
          expiresAt: Date.now() + MY_COURSES_TTL_MS,
          userId: activeUserId,
        });
      }
      return data;
    } finally {
      myCoursesInFlight.delete(key);
    }
  })();

  myCoursesInFlight.set(key, p);
  return p;
}

export async function getCachedDashboardData(
  force = false
): Promise<{ status: number; data: DashboardPayload | null }> {
  const now = Date.now();
  if (!force && dashboardCache && dashboardCache.expiresAt > now) {
    return { status: 200, data: dashboardCache.value };
  }
  if (!force && dashboardInFlight) {
    return dashboardInFlight;
  }

  dashboardInFlight = (async () => {
    try {
      const res = await fetch("/api/dashboard", { credentials: "same-origin" });
      if (res.status === 401 || !res.ok) {
        if (res.status === 401) clearAppClientStore();
        return { status: res.status, data: null };
      }
      const json = await res.json();
      if (json?.success) {
        if (json.user?.id) {
          ensureUserScope(json.user.id);
          // Warm authMe cache from dashboard user payload
          if (!authMeCache || authMeCache.expiresAt <= Date.now()) {
            authMeCache = {
              value: {
                id: json.user.id,
                name: json.user.name,
                email: json.user.email,
                role: json.user.role,
                image: json.user.image ?? null,
                xp: json.user.xp ?? 0,
                level: json.user.level ?? 1,
                levelProgressXp: json.user.levelProgressXp ?? 0,
                targetXp: json.user.targetXp ?? 1000,
              },
              expiresAt: Date.now() + AUTH_TTL_MS,
              userId: json.user.id,
            };
          }
        }
        dashboardCache = {
          value: json,
          expiresAt: Date.now() + DASHBOARD_TTL_MS,
          userId: json.user?.id ?? activeUserId,
        };
      }
      return { status: res.status, data: json };
    } catch {
      return { status: 0, data: null };
    } finally {
      dashboardInFlight = null;
    }
  })();

  return dashboardInFlight;
}
