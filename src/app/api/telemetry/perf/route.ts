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

const MAX_ROUTE_STATS = 50;
const routeStats = new Map<string, RouteAggregate>();
let totalClientErrors = 0;

function pruneRouteStats() {
  while (routeStats.size >= MAX_ROUTE_STATS) {
    const oldest = routeStats.keys().next().value;
    if (!oldest) break;
    routeStats.delete(oldest);
  }
}

/**
 * Privacy-preserving anonymized RUM telemetry ingestion.
 * Stores bounded in-memory aggregates (zero PII, zero database bloat).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const errorsDelta =
      typeof body.clientErrors === "number" && body.clientErrors >= 0 && body.clientErrors <= 100
        ? Math.floor(body.clientErrors)
        : 0;
    totalClientErrors += errorsDelta;

    const samples = Array.isArray(body.samples) ? body.samples.slice(0, 20) : [];
    for (const s of samples) {
      if (!s || typeof s.route !== "string") continue;
      const route = sanitizePerfRoute(s.route).slice(0, 64);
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
      if (s.slowRoute) prev.slowCount += 1;
      if (typeof s.routeMs === "number" && s.routeMs >= 0 && s.routeMs < 120000) {
        prev.sumRouteMs += s.routeMs;
        prev.maxRouteMs = Math.max(prev.maxRouteMs, s.routeMs);
      }
      if (typeof s.lcpMs === "number" && s.lcpMs >= 0 && s.lcpMs < 120000) {
        prev.maxLcpMs = Math.max(prev.maxLcpMs, s.lcpMs);
      }
      if (typeof s.inpMs === "number" && s.inpMs >= 0 && s.inpMs < 60000) {
        prev.maxInpMs = Math.max(prev.maxInpMs, s.inpMs);
      }
      if (typeof s.cls === "number" && s.cls >= 0 && s.cls < 10) {
        prev.maxCls = Math.max(prev.maxCls, s.cls);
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
