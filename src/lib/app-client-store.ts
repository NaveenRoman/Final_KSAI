"use client";

/**
 * Shared client-side request deduplication and short-TTL state store.
 *
 * - Coalesces concurrent identical GET requests across mounted components
 *   (e.g., LeftSidebar, TopNavbar, MobileNavigationDrawer, and active page).
 * - Enforces strict user isolation via monotonic authEpoch + per-slice epochs:
 *   clearing, logging out, or switching accounts invalidates all in-flight
 *   requests so stale responses from prior sessions can never populate cache.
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
  isDemoQa?: boolean;
  subscription?: {
    daysRemaining: number;
    endDate: string | null;
    status?: string;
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
  isDemoQa?: boolean;
  allCoursesUnlocked?: boolean;
  enrollments?: Array<{
    id: string;
    courseId: string;
    [key: string]: unknown;
  }>;
  subscription?: Record<string, unknown> | null;
  error?: string;
}

export interface CertificateRecord {
  certificateId: string;
  courseId: string;
  courseTitle: string;
  courseLanguage: string;
  courseLevel: string;
  instructor: string;
  studentName: string;
  studentCollege: string;
  studentDepartment: string;
  progress: number;
  completedChapters: number;
  totalChapters: number;
  isCompleted: boolean;
  issueDate: string | null;
  enrolledAt: string;
}

export interface MyCertificatesResponse {
  user?: {
    name: string;
    email: string;
    college?: string | null;
    department?: string | null;
  };
  certificates?: CertificateRecord[];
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
let authEpoch = 0;

let authMeEpoch = 0;
let subEpoch = 0;
let coursesEpoch = 0;
let myCoursesEpoch = 0;
let myCertsEpoch = 0;
let dashboardEpoch = 0;
let collegesEpoch = 0;
let leaderboardEpoch = 0;

let authMeCache: CacheEntry<AuthMeUser | null> | null = null;
let authMeInFlight: Promise<{ status: number; user: AuthMeUser | null }> | null = null;

let subCache: CacheEntry<SubscriptionStatusData> | null = null;
let subInFlight: Promise<SubscriptionStatusData | null> | null = null;

let coursesCache: CacheEntry<CatalogCourse[]> | null = null;
let coursesInFlight: Promise<CatalogCourse[]> | null = null;

let collegesCache: CacheEntry<string[]> | null = null;
let collegesInFlight: Promise<string[]> | null = null;

const myCoursesCache = new Map<string, CacheEntry<MyCoursesResponse>>();
const myCoursesInFlight = new Map<string, Promise<MyCoursesResponse>>();

const myCertsCache = new Map<string, CacheEntry<MyCertificatesResponse>>();
const myCertsInFlight = new Map<string, Promise<MyCertificatesResponse>>();

const leaderboardCache = new Map<string, CacheEntry<Record<string, unknown>>>();
const leaderboardInFlight = new Map<string, Promise<Record<string, unknown> | null>>();

let dashboardCache: CacheEntry<DashboardPayload> | null = null;
let dashboardInFlight: Promise<{ status: number; data: DashboardPayload | null }> | null = null;

const AUTH_TTL_MS = 30_000;
const SUB_TTL_MS = 30_000;
const COURSES_TTL_MS = 60_000;
const MY_COURSES_TTL_MS = 20_000;
const MY_CERTS_TTL_MS = 20_000;
const DASHBOARD_TTL_MS = 15_000;
const COLLEGES_TTL_MS = 120_000;
const LEADERBOARD_TTL_MS = 15_000;
const MAX_USER_MAP_ENTRIES = 8;

const AUTH_SYNC_CHANNEL = "ksai_auth_sync";
const AUTH_SYNC_STORAGE_KEY = "ksai_auth_sync_evt";
const tabListeners = new Set<(reason: "LOGOUT" | "USER_SWITCH") => void>();
let syncChannel: BroadcastChannel | null = null;
let crossTabSyncInitialized = false;

function pruneUserMap<T>(map: Map<string, CacheEntry<T>>, now = Date.now()) {
  for (const [k, entry] of map.entries()) {
    if (entry.expiresAt <= now || (activeUserId && entry.userId !== activeUserId)) {
      map.delete(k);
    }
  }
  while (map.size >= MAX_USER_MAP_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (!oldestKey) break;
    map.delete(oldestKey);
  }
}

function handleRemoteAuthSync(type: "LOGOUT" | "USER_SWITCH", remoteUserId: string | null) {
  if (type === "LOGOUT" || (remoteUserId && activeUserId && remoteUserId !== activeUserId)) {
    clearAppClientStore(false);
    for (const cb of tabListeners) {
      try {
        cb(type);
      } catch {}
    }
  }
}

function initCrossTabSync() {
  if (crossTabSyncInitialized || typeof window === "undefined") return;
  crossTabSyncInitialized = true;

  try {
    if (typeof BroadcastChannel === "function") {
      syncChannel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      syncChannel.onmessage = (evt: MessageEvent<{ type?: "LOGOUT" | "USER_SWITCH"; userId?: string | null }>) => {
        const msg = evt?.data;
        if (msg?.type === "LOGOUT" || msg?.type === "USER_SWITCH") {
          handleRemoteAuthSync(msg.type, msg.userId ?? null);
        }
      };
    }
  } catch {}

  try {
    window.addEventListener("storage", (evt: StorageEvent) => {
      if (evt.key !== AUTH_SYNC_STORAGE_KEY || !evt.newValue) return;
      try {
        const msg = JSON.parse(evt.newValue) as { type?: "LOGOUT" | "USER_SWITCH"; userId?: string | null };
        if (msg?.type === "LOGOUT" || msg?.type === "USER_SWITCH") {
          handleRemoteAuthSync(msg.type, msg.userId ?? null);
        }
      } catch {}
    });
  } catch {}
}

function broadcastAuthSync(type: "LOGOUT" | "USER_SWITCH", userId: string | null) {
  if (typeof window === "undefined") return;
  initCrossTabSync();
  const payload = { type, userId, ts: Date.now() };
  try {
    syncChannel?.postMessage(payload);
  } catch {}
  try {
    window.localStorage?.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

function ensureUserScope(userId: string | null | undefined, broadcast = true) {
  const normalized = userId || null;
  if (activeUserId && normalized && activeUserId !== normalized) {
    authEpoch += 1;
    authMeEpoch += 1;
    subEpoch += 1;
    myCoursesEpoch += 1;
    myCertsEpoch += 1;
    dashboardEpoch += 1;
    leaderboardEpoch += 1;
    subCache = null;
    subInFlight = null;
    myCoursesCache.clear();
    myCoursesInFlight.clear();
    myCertsCache.clear();
    myCertsInFlight.clear();
    leaderboardCache.clear();
    leaderboardInFlight.clear();
    dashboardCache = null;
    dashboardInFlight = null;
    if (broadcast) {
      broadcastAuthSync("USER_SWITCH", normalized);
    }
  }
  if (normalized) {
    activeUserId = normalized;
  }
}

function isUserCacheValid<T>(entry: CacheEntry<T> | null | undefined, now = Date.now()): entry is CacheEntry<T> {
  if (!entry || entry.expiresAt <= now) return false;
  if (!activeUserId) return false;
  return entry.userId === activeUserId;
}

export function clearAppClientStore(broadcast = true): void {
  authEpoch += 1;
  authMeEpoch += 1;
  subEpoch += 1;
  myCoursesEpoch += 1;
  myCertsEpoch += 1;
  dashboardEpoch += 1;
  leaderboardEpoch += 1;

  activeUserId = null;
  authMeCache = null;
  authMeInFlight = null;
  subCache = null;
  subInFlight = null;
  myCoursesCache.clear();
  myCoursesInFlight.clear();
  myCertsCache.clear();
  myCertsInFlight.clear();
  leaderboardCache.clear();
  leaderboardInFlight.clear();
  dashboardCache = null;
  dashboardInFlight = null;

  if (broadcast) {
    broadcastAuthSync("LOGOUT", null);
  }
}

export function invalidateAppClientStore(
  slices?: Array<"authMe" | "subscription" | "courses" | "myCourses" | "certificates" | "dashboard">
): void {
  if (!slices || slices.length === 0) {
    clearAppClientStore();
    coursesEpoch += 1;
    coursesCache = null;
    coursesInFlight = null;
    collegesEpoch += 1;
    collegesCache = null;
    collegesInFlight = null;
    return;
  }
  for (const s of slices) {
    if (s === "authMe") {
      authMeEpoch += 1;
      authMeCache = null;
      authMeInFlight = null;
    } else if (s === "subscription") {
      subEpoch += 1;
      subCache = null;
      subInFlight = null;
    } else if (s === "courses") {
      coursesEpoch += 1;
      coursesCache = null;
      coursesInFlight = null;
    } else if (s === "myCourses") {
      myCoursesEpoch += 1;
      myCoursesCache.clear();
      myCoursesInFlight.clear();
    } else if (s === "certificates") {
      myCertsEpoch += 1;
      myCertsCache.clear();
      myCertsInFlight.clear();
    } else if (s === "dashboard") {
      dashboardEpoch += 1;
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
  authMeEpoch += 1;
  authMeInFlight = null;
  authMeCache = {
    value: user,
    expiresAt: Date.now() + AUTH_TTL_MS,
    userId: user.id,
  };
}

export function getSnapshotAuthMe(): AuthMeUser | null {
  if (isUserCacheValid(authMeCache)) {
    return authMeCache.value;
  }
  return null;
}

export function getSnapshotSubscription(): SubscriptionStatusData | null {
  if (isUserCacheValid(subCache)) {
    return subCache.value;
  }
  return null;
}

export function getSnapshotDashboard(): DashboardPayload | null {
  if (isUserCacheValid(dashboardCache)) {
    return dashboardCache.value;
  }
  return null;
}

/**
 * Revalidates session if a protected route is restored from browser bfcache
 * (e.g., pressing Back after logging out) or if another tab logs out/switches accounts.
 */
export function installBfcacheSessionGuard(): () => void {
  if (typeof window === "undefined") return () => {};
  initCrossTabSync();

  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    const priorUserId = activeUserId;
    void getCachedAuthMe(true).then(({ status, user }) => {
      if (status === 401 || !user?.id || (priorUserId && user.id !== priorUserId)) {
        clearAppClientStore(false);
        window.location.replace("/auth");
      }
    });
  };

  const onRemoteSync = () => {
    window.location.replace("/auth");
  };

  tabListeners.add(onRemoteSync);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    tabListeners.delete(onRemoteSync);
    window.removeEventListener("pageshow", onPageShow);
  };
}

export async function getCachedAuthMe(
  force = false
): Promise<{ status: number; user: AuthMeUser | null }> {
  const now = Date.now();
  if (!force && isUserCacheValid(authMeCache, now)) {
    return { status: authMeCache.value ? 200 : 401, user: authMeCache.value };
  }
  if (!force && authMeInFlight) {
    return authMeInFlight;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = authMeEpoch;
  const promise = (async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "same-origin" });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== authMeEpoch) {
        return { status: 0, user: null };
      }
      if (res.status === 401 || !res.ok) {
        clearAppClientStore();
        return { status: res.status, user: null };
      }
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return { status: res.status, user: null };
      }
      const json = await res.json();
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== authMeEpoch) {
        return { status: 0, user: null };
      }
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
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === authMeEpoch) {
        authMeInFlight = null;
      }
    }
  })();

  authMeInFlight = promise;
  return promise;
}

export async function getCachedSubscriptionStatus(
  force = false
): Promise<SubscriptionStatusData | null> {
  const now = Date.now();
  if (!force && isUserCacheValid(subCache, now)) {
    return subCache.value;
  }
  if (!force && subInFlight) {
    return subInFlight;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = subEpoch;
  const reqUserId = activeUserId;
  const promise = (async () => {
    try {
      const res = await fetch("/api/subscription/status", { credentials: "same-origin" });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== subEpoch) {
        return null;
      }
      if (res.status === 401) {
        clearAppClientStore();
        return { hasActiveSubscription: false, plan: null, subscription: null, features: [] };
      }
      if (!res.ok) {
        return { hasActiveSubscription: false, plan: null, subscription: null, features: [] };
      }
      const data = (await res.json()) as SubscriptionStatusData;
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== subEpoch) {
        return null;
      }
      const scopedUserId = activeUserId ?? reqUserId;
      if (scopedUserId) {
        subCache = {
          value: data,
          expiresAt: Date.now() + SUB_TTL_MS,
          userId: scopedUserId,
        };
      }
      return data;
    } catch {
      return { hasActiveSubscription: false, plan: null, subscription: null, features: [] };
    } finally {
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === subEpoch) {
        subInFlight = null;
      }
    }
  })();

  subInFlight = promise;
  return promise;
}

export async function getCachedCoursesCatalog(force = false): Promise<CatalogCourse[]> {
  const now = Date.now();
  if (!force && coursesCache && coursesCache.expiresAt > now) {
    return coursesCache.value;
  }
  if (!force && coursesInFlight) {
    return coursesInFlight;
  }

  const reqSliceEpoch = coursesEpoch;
  const promise = (async () => {
    try {
      const res = await fetch("/api/courses");
      const data = await res.json();
      if (reqSliceEpoch !== coursesEpoch) {
        return [];
      }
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
      if (reqSliceEpoch === coursesEpoch) {
        coursesInFlight = null;
      }
    }
  })();

  coursesInFlight = promise;
  return promise;
}

export async function getCachedMyCourses(email: string, force = false): Promise<MyCoursesResponse> {
  const key = email.toLowerCase().trim();
  const now = Date.now();
  const cached = myCoursesCache.get(key);
  if (!force && isUserCacheValid(cached, now)) {
    return cached.value;
  }
  const existing = myCoursesInFlight.get(key);
  if (!force && existing) {
    return existing;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = myCoursesEpoch;
  const reqUserId = activeUserId;
  const promise = (async () => {
    try {
      const res = await fetch(`/api/courses/my-courses?email=${encodeURIComponent(key)}`, {
        credentials: "same-origin",
      });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== myCoursesEpoch) {
        return { success: false, error: "Session changed" };
      }
      if (res.status === 401) {
        clearAppClientStore();
        return { success: false, error: "Unauthorized" };
      }
      const data = (await res.json()) as MyCoursesResponse;
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== myCoursesEpoch) {
        return { success: false, error: "Session changed" };
      }
      const scopedUserId = activeUserId ?? reqUserId;
      if (res.ok && data?.success && scopedUserId) {
        pruneUserMap(myCoursesCache);
        myCoursesCache.set(key, {
          value: data,
          expiresAt: Date.now() + MY_COURSES_TTL_MS,
          userId: scopedUserId,
        });
      }
      return data;
    } catch {
      return { success: false, error: "Failed to load courses" };
    } finally {
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === myCoursesEpoch) {
        myCoursesInFlight.delete(key);
      }
    }
  })();

  myCoursesInFlight.set(key, promise);
  return promise;
}

export async function getCachedMyCertificates(
  email: string,
  force = false
): Promise<MyCertificatesResponse> {
  const key = email.toLowerCase().trim();
  const now = Date.now();
  const cached = myCertsCache.get(key);
  if (!force && isUserCacheValid(cached, now)) {
    return cached.value;
  }
  const existing = myCertsInFlight.get(key);
  if (!force && existing) {
    return existing;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = myCertsEpoch;
  const reqUserId = activeUserId;
  const promise = (async () => {
    try {
      const res = await fetch(`/api/certificates/my-certificates?email=${encodeURIComponent(key)}`, {
        credentials: "same-origin",
      });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== myCertsEpoch) {
        return { error: "Session changed", certificates: [] };
      }
      if (res.status === 401) {
        clearAppClientStore();
        return { error: "Unauthorized", certificates: [] };
      }
      const data = (await res.json()) as MyCertificatesResponse;
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== myCertsEpoch) {
        return { error: "Session changed", certificates: [] };
      }
      const scopedUserId = activeUserId ?? reqUserId;
      if (res.ok && Array.isArray(data?.certificates) && scopedUserId) {
        pruneUserMap(myCertsCache);
        myCertsCache.set(key, {
          value: data,
          expiresAt: Date.now() + MY_CERTS_TTL_MS,
          userId: scopedUserId,
        });
      }
      return data;
    } catch {
      return { error: "Failed to fetch certificates", certificates: [] };
    } finally {
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === myCertsEpoch) {
        myCertsInFlight.delete(key);
      }
    }
  })();

  myCertsInFlight.set(key, promise);
  return promise;
}

export async function getCachedDashboardData(
  force = false
): Promise<{ status: number; data: DashboardPayload | null }> {
  const now = Date.now();
  if (!force && isUserCacheValid(dashboardCache, now)) {
    return { status: 200, data: dashboardCache.value };
  }
  if (!force && dashboardInFlight) {
    return dashboardInFlight;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = dashboardEpoch;
  const promise = (async () => {
    try {
      const res = await fetch("/api/dashboard", { credentials: "same-origin" });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== dashboardEpoch) {
        return { status: 0, data: null };
      }
      if (res.status === 401 || !res.ok) {
        if (res.status === 401) clearAppClientStore();
        return { status: res.status, data: null };
      }
      const json = await res.json();
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== dashboardEpoch) {
        return { status: 0, data: null };
      }
      if (json?.success) {
        if (json.user?.id) {
          ensureUserScope(json.user.id);
          if (!isUserCacheValid(authMeCache, Date.now())) {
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
        const scopedUserId = json.user?.id ?? activeUserId;
        if (scopedUserId) {
          dashboardCache = {
            value: json,
            expiresAt: Date.now() + DASHBOARD_TTL_MS,
            userId: scopedUserId,
          };
        }
      }
      return { status: res.status, data: json };
    } catch {
      return { status: 0, data: null };
    } finally {
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === dashboardEpoch) {
        dashboardInFlight = null;
      }
    }
  })();

  dashboardInFlight = promise;
  return promise;
}

export async function getCachedColleges(force = false): Promise<string[]> {
  const now = Date.now();
  if (!force && collegesCache && collegesCache.expiresAt > now) {
    return collegesCache.value;
  }
  if (!force && collegesInFlight) {
    return collegesInFlight;
  }

  const reqSliceEpoch = collegesEpoch;
  const promise = (async () => {
    try {
      const res = await fetch("/api/colleges");
      const data = await res.json();
      if (reqSliceEpoch !== collegesEpoch) {
        return [];
      }
      const list = Array.isArray(data?.colleges) ? (data.colleges as string[]) : [];
      collegesCache = {
        value: list,
        expiresAt: Date.now() + COLLEGES_TTL_MS,
      };
      return list;
    } catch {
      return [];
    } finally {
      if (reqSliceEpoch === collegesEpoch) {
        collegesInFlight = null;
      }
    }
  })();

  collegesInFlight = promise;
  return promise;
}

export async function getCachedLeaderboard(
  url: string,
  force = false
): Promise<Record<string, unknown> | null> {
  const now = Date.now();
  const cached = leaderboardCache.get(url);
  if (!force && isUserCacheValid(cached, now)) {
    return cached.value;
  }
  const existing = leaderboardInFlight.get(url);
  if (!force && existing) {
    return existing;
  }

  const reqAuthEpoch = authEpoch;
  const reqSliceEpoch = leaderboardEpoch;
  const reqUserId = activeUserId;
  const promise = (async () => {
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== leaderboardEpoch) {
        return null;
      }
      if (res.status === 401) {
        clearAppClientStore();
        return null;
      }
      const data = (await res.json()) as Record<string, unknown>;
      if (reqAuthEpoch !== authEpoch || reqSliceEpoch !== leaderboardEpoch) {
        return null;
      }
      const scopedUserId = activeUserId ?? reqUserId;
      if (res.ok && data && scopedUserId) {
        pruneUserMap(leaderboardCache);
        leaderboardCache.set(url, {
          value: data,
          expiresAt: Date.now() + LEADERBOARD_TTL_MS,
          userId: scopedUserId,
        });
      }
      return data;
    } catch {
      return null;
    } finally {
      if (reqAuthEpoch === authEpoch && reqSliceEpoch === leaderboardEpoch) {
        leaderboardInFlight.delete(url);
      }
    }
  })();

  leaderboardInFlight.set(url, promise);
  return promise;
}
