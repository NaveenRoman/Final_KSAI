import { PrismaClient } from "@/generated/client";

// Cloud deployment markers (Vercel, Railway, Render, Fly, Netlify, or CI)
const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
const isCloudDeployment =
  isVercel ||
  process.env.CI === "1" ||
  process.env.CI === "true" ||
  Boolean(process.env.RAILWAY_ENVIRONMENT) ||
  Boolean(process.env.RENDER) ||
  Boolean(process.env.FLY_APP_NAME) ||
  process.env.NETLIFY === "true";

const isBuildPhase =
  process.env.NEXT_PHASE === "phase-production-build" ||
  process.env.npm_lifecycle_event === "build";

// In local dev, preserve PostgreSQL URL if present, or fallback to file:./dev.db for SQLite
const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined };

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;

  const isPostgresUrl = Boolean(
    url && (url.startsWith("postgres://") || url.startsWith("postgresql://"))
  );

  // During build phase, do not block static page data collection if PostgreSQL is not connected
  if (isBuildPhase) {
    return url || "file:./dev.db";
  }

  // Strictly require PostgreSQL in production runtime (cloud deployments or self-hosted VPS), never allowing SQLite
  if (isCloudDeployment || process.env.NODE_ENV === "production") {
    if (!isPostgresUrl) {
      throw new Error(
        "FATAL: Production database misconfigured. DATABASE_URL environment variable must be set and start with 'postgresql://' or 'postgres://'."
      );
    }
    return url!;
  }

  return url || "file:./dev.db";
}

let _prismaInstance: PrismaClient | null = null;

function getClient(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }
  if (!_prismaInstance) {
    _prismaInstance = new PrismaClient({
      datasources: {
        db: {
          url: getDatabaseUrl(),
        },
      },
      log:
        process.env.NODE_ENV !== "production"
          ? ["query", "error", "warn"]
          : ["error", "warn"],
    });
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = _prismaInstance;
    }
  }
  return _prismaInstance;
}

// Lazy initialization via Proxy ensures module evaluation during build never triggers premature connection
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getClient();
    const value = Reflect.get(client, prop, receiver);
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});

