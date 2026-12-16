export interface SanitizedDatabaseMetadata {
  scheme: "postgresql" | "sqlite" | "unknown";
  hostname: string | null;
  region: string | null;
  pooled: boolean;
  sslRequired: boolean;
  functionRegion: string | null;
}

const REGION_RE = /\.([a-z]{2}-[a-z]+-\d)\./i;

/**
 * Extracts strictly non-secret host, cloud region, pooling, and SSL flags
 * from a connection string. Never returns credentials, usernames, paths, or query secrets.
 */
export function getSanitizedDatabaseMetadata(
  rawUrl = process.env.DATABASE_URL || "",
  vercelRegion = process.env.VERCEL_REGION || ""
): SanitizedDatabaseMetadata {
  const trimmed = (rawUrl || "").trim();
  const functionRegion = vercelRegion ? vercelRegion.trim() : null;

  if (!trimmed) {
    return {
      scheme: "unknown",
      hostname: null,
      region: null,
      pooled: false,
      sslRequired: false,
      functionRegion,
    };
  }

  if (trimmed.startsWith("file:")) {
    return {
      scheme: "sqlite",
      hostname: null,
      region: null,
      pooled: false,
      sslRequired: false,
      functionRegion,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const scheme =
      parsed.protocol === "postgresql:" || parsed.protocol === "postgres:"
        ? "postgresql"
        : "unknown";
    const hostname = parsed.hostname || null;
    const regionMatch = hostname ? hostname.match(REGION_RE) : null;
    const region = regionMatch ? regionMatch[1].toLowerCase() : null;
    const sslMode = (parsed.searchParams.get("sslmode") || "").toLowerCase();

    return {
      scheme,
      hostname,
      region,
      pooled: Boolean(hostname && hostname.includes("-pooler")),
      sslRequired: sslMode === "require" || sslMode === "verify-full" || sslMode === "verify-ca",
      functionRegion,
    };
  } catch {
    return {
      scheme: "unknown",
      hostname: null,
      region: null,
      pooled: false,
      sslRequired: false,
      functionRegion,
    };
  }
}
