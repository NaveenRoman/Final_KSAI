/**
 * KnowledgeStream AI — High-Performance Bounded In-Memory Curriculum Cache
 *
 * Caches public static curriculum metadata (courses list, chapter outlines)
 * in memory with request coalescing, bounded entry eviction, and safe TTL invalidation.
 *
 * CRITICAL SAFETY:
 * - NEVER use this cache for sensitive user-specific data or session records.
 * - Strictly for public curriculum structure that changes only on deployment.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds
const MAX_CACHE_ENTRIES = 100;

function pruneAndEnforceLimit(now: number) {
  for (const [k, entry] of memoryCache.entries()) {
    if (entry.expiresAt <= now) {
      memoryCache.delete(k);
    }
  }
  while (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (!oldestKey) break;
    memoryCache.delete(oldestKey);
  }
}

export async function getCachedCurriculum<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<T> {
  const now = Date.now();
  const cached = memoryCache.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  // Request coalescing: If a fetch for this key is already in progress, await it
  const existingPromise = inFlightRequests.get(key);
  if (existingPromise) {
    return existingPromise as Promise<T>;
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      const writeNow = Date.now();
      pruneAndEnforceLimit(writeNow);
      memoryCache.set(key, {
        data,
        expiresAt: writeNow + ttlMs,
      });
      return data;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

export function invalidateCurriculumCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(keyPrefix)) {
      memoryCache.delete(key);
    }
  }
}
