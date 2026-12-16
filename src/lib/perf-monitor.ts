"use client";

import { sanitizePerfRoute } from "@/lib/perf-route";
export { sanitizePerfRoute };

export interface PerfMetricSample {
  route: string;
  lcpMs?: number;
  inpMs?: number;
  cls?: number;
  routeMs?: number;
  usableMs?: number;
  apiLatencyMs?: number;
  slowRoute?: boolean;
  clientErrors?: number;
}

const MAX_BUFFER = 20;
const SLOW_ROUTE_THRESHOLD_MS = 500;

const buffer: PerfMetricSample[] = [];
let clientErrorCount = 0;

export function recordRouteTiming(route: string, routeMs: number, usableMs?: number): void {
  if (typeof window === "undefined") return;
  if (buffer.length >= MAX_BUFFER) {
    buffer.shift();
  }
  buffer.push({
    route: sanitizePerfRoute(route),
    routeMs: Math.round(routeMs),
    usableMs: usableMs !== undefined ? Math.round(usableMs) : undefined,
    slowRoute: routeMs >= SLOW_ROUTE_THRESHOLD_MS,
  });
}

export function flushPerfSamples(): void {
  if (typeof window === "undefined") return;
  if (buffer.length === 0 && clientErrorCount === 0) return;

  const payload = JSON.stringify({
    samples: buffer.splice(0, MAX_BUFFER),
    clientErrors: clientErrorCount,
  });
  clientErrorCount = 0;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/telemetry/perf", blob);
    }
  } catch {}
}

/**
 * Installs lightweight Web Vitals (LCP, CLS, INP) and client error observers.
 * Cleans up all observers and listeners on unmount to guarantee zero memory leaks.
 */
export function installPerfObservers(getPathname: () => string): () => void {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
    return () => {};
  }

  const observers: PerformanceObserver[] = [];
  let maxInp = 0;
  let clsTotal = 0;
  let lastLcp = 0;

  const safeObserve = (type: string, cb: (list: PerformanceObserverEntryList) => void, buffered = true) => {
    try {
      const po = new PerformanceObserver(cb);
      po.observe({ type, buffered } as PerformanceObserverInit);
      observers.push(po);
    } catch {}
  };

  safeObserve("largest-contentful-paint", (list) => {
    const entries = list.getEntries();
    const last = entries[entries.length - 1];
    if (last) lastLcp = Math.round(last.startTime);
  });

  safeObserve("layout-shift", (list) => {
    for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
      if (!entry.hadRecentInput && typeof entry.value === "number") {
        clsTotal += entry.value;
      }
    }
  });

  safeObserve("event", (list) => {
    for (const entry of list.getEntries() as Array<PerformanceEntry & { interactionId?: number }>) {
      if (entry.interactionId && entry.duration > maxInp) {
        maxInp = Math.round(entry.duration);
      }
    }
  });

  const onError = () => {
    clientErrorCount += 1;
  };

  const onVisibilityOrHide = () => {
    if (document.visibilityState === "hidden") {
      if (lastLcp > 0 || clsTotal > 0 || maxInp > 0) {
        if (buffer.length >= MAX_BUFFER) buffer.shift();
        buffer.push({
          route: sanitizePerfRoute(getPathname()),
          lcpMs: lastLcp || undefined,
          inpMs: maxInp || undefined,
          cls: Number(clsTotal.toFixed(4)),
        });
        lastLcp = 0;
        maxInp = 0;
        clsTotal = 0;
      }
      flushPerfSamples();
    }
  };

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onError);
  document.addEventListener("visibilitychange", onVisibilityOrHide);
  window.addEventListener("pagehide", flushPerfSamples);

  return () => {
    for (const po of observers) {
      try {
        po.disconnect();
      } catch {}
    }
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onError);
    document.removeEventListener("visibilitychange", onVisibilityOrHide);
    window.removeEventListener("pagehide", flushPerfSamples);
  };
}
