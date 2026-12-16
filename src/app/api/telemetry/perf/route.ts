import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { sanitizePerfRoute } from "@/lib/perf-route";

interface RouteAggregate {
  count: number;
  slowCount: number;
  maxRouteMs: number;
  sumRouteMs: number;
  maxLcpMs: number;
  maxInpMs: number;
  maxCls: number;
  updatedAt: number;
}

interface RateBucket {
  count: number;
  windowStart: number;
}

const MAX_ROUTE_STATS = 50;
const MAX_PAYLOAD_BYTES = 8192;
const MAX_SAMPLES_PER_BATCH = 20;
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 60;
const MAX_RATE_BUCKETS = 500;

const routeStats = new Map<string, RouteAggregate>();
const rateBuckets = new Map<string, RateBucket>();
let totalClientErrors = 0;

function pruneRouteStats() {
  while (routeStats.size >= MAX_ROUTE_STATS) {
    const oldest = routeStats.keys().next().value;
    if (!oldest) break;
    routeStats.delete(oldest);
  }
}

function getClientRateKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "anonymous-client";
}

function checkRateLimit(clientKey: string, now = Date.now()): boolean {
  for (const [k, bucket] of rateBuckets.entries()) {
    if (now - bucket.windowStart >= RATE_WINDOW_MS) {
      rateBuckets.delete(k);
    }
  }
  while (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldest = rateBuckets.keys().next().value;
    if (!oldest) break;
    rateBuckets.delete(oldest);
  }

  const existing = rateBuckets.get(clientKey);
  if (!existing || now - existing.windowStart >= RATE_WINDOW_MS) {
    rateBuckets.set(clientKey, { count: 1, windowStart: now });
    return true;
  }
  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  existing.count += 1;
  return true;
}

/**
 * Privacy-preserving anonymized RUM telemetry ingestion.
 * Stores bounded in-memory aggregates (zero PII, payload & rate bounded).
 */
export async function POST(req: Request) {
  try {
    const clientKey = getClientRateKey(req);
    if (!checkRateLimit(clientKey)) {
      return NextResponse.json(
        { ok: false, error: "Rate limit exceeded" },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader !== null) {
      const declaredLen = Number(contentLengthHeader);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_PAYLOAD_BYTES) {
        return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
      }
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_PAYLOAD_BYTES) {
      return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
    }

    const body = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const rawErrors = body.clientErrors;
    const errorsDelta =
      typeof rawErrors === "number" &&
      Number.isFinite(rawErrors) &&
      rawErrors >= 0 &&
      rawErrors <= 100
        ? Math.floor(rawErrors)
        : 0;
    totalClientErrors += errorsDelta;

    const rawSamples = Array.isArray(body.samples)
      ? body.samples.slice(0, MAX_SAMPLES_PER_BATCH)
      : [];

    for (const s of rawSamples) {
      if (!s || typeof s !== "object" || Array.isArray(s)) continue;
      const sample = s as Record<string, unknown>;
      if (typeof sample.route !== "string" || sample.route.length > 512) continue;
      const route = sanitizePerfRoute(sample.route).slice(0, 64);
      if (!routeStats.has(route)) {
        pruneRouteStats();
      }
      const prev = routeStats.get(route) || {
        count: 0,
        slowCount: 0,
        maxRouteMs: 0,
        sumRouteMs: 0,
        maxLcpMs: 0,
        maxInpMs: 0,
        maxCls: 0,
        updatedAt: Date.now(),
      };
      prev.count += 1;
      if (sample.slowRoute === true) prev.slowCount += 1;
      if (
        typeof sample.routeMs === "number" &&
        Number.isFinite(sample.routeMs) &&
        sample.routeMs >= 0 &&
        sample.routeMs < 120000
      ) {
        prev.sumRouteMs += sample.routeMs;
        prev.maxRouteMs = Math.max(prev.maxRouteMs, sample.routeMs);
      }
      if (
        typeof sample.lcpMs === "number" &&
        Number.isFinite(sample.lcpMs) &&
        sample.lcpMs >= 0 &&
        sample.lcpMs < 120000
      ) {
        prev.maxLcpMs = Math.max(prev.maxLcpMs, sample.lcpMs);
      }
      if (
        typeof sample.inpMs === "number" &&
        Number.isFinite(sample.inpMs) &&
        sample.inpMs >= 0 &&
        sample.inpMs < 60000
      ) {
        prev.maxInpMs = Math.max(prev.maxInpMs, sample.inpMs);
      }
      if (
        typeof sample.cls === "number" &&
        Number.isFinite(sample.cls) &&
        sample.cls >= 0 &&
        sample.cls < 10
      ) {
        prev.maxCls = Math.max(prev.maxCls, sample.cls);
      }
      prev.updatedAt = Date.now();
      routeStats.set(route, prev);
    }

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const admin = await getAdminUser(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const routes = Array.from(routeStats.entries()).map(([route, agg]) => ({
    route,
    count: agg.count,
    slowRatePct: agg.count > 0 ? Math.round((agg.slowCount / agg.count) * 100) : 0,
    avgRouteMs: agg.count > 0 ? Math.round(agg.sumRouteMs / agg.count) : 0,
    maxRouteMs: agg.maxRouteMs,
    maxLcpMs: agg.maxLcpMs,
    maxInpMs: agg.maxInpMs,
    maxCls: agg.maxCls,
  }));

  return NextResponse.json(
    {
      totalClientErrors,
      trackedRoutes: routes.length,
      routes,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
