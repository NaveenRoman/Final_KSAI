const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LONG_ID_RE = /^[a-z0-9_-]{16,}$/i;

/**
 * Strips query parameters, hashes, emails, UUIDs, and dynamic IDs from pathnames
 * so no PII or session tokens can ever leave the client or enter telemetry storage.
 */
export function sanitizePerfRoute(rawPathname: string): string {
  const pathOnly = (rawPathname || "/").split("?")[0].split("#")[0].trim() || "/";
  if (pathOnly.includes("@")) return "/redacted";
  const segments = pathOnly.split("/").filter(Boolean).map((seg, idx, arr) => {
    if (UUID_RE.test(seg)) return "[id]";
    if (/^\d+$/.test(seg)) return "[id]";
    if (LONG_ID_RE.test(seg)) return "[id]";
    if (idx > 0 && arr[idx - 1] === "courses" && !["catalog", "c", "cpp", "java", "python"].includes(seg)) {
      return "[courseSlug]";
    }
    return seg;
  });
  return "/" + segments.join("/");
}
