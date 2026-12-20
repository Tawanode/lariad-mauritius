/**
 * Pure Web/Node-compatible canonical public website URL helpers.
 * Zero `@/` aliases so `node --test` imports directly.
 */

export const CANONICAL_PUBLIC_SITE_URL = "https://lescalevanille.com";

export function getPublicSiteOrigin(envSiteUrl?: string | null): string {
  const raw = (envSiteUrl ?? "").trim();
  if (!raw) return CANONICAL_PUBLIC_SITE_URL;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return CANONICAL_PUBLIC_SITE_URL;
    }
    const host = parsed.hostname.toLowerCase();
    // Never allow an admin subdomain to be treated as the public site origin.
    if (host.startsWith("admin.")) {
      return CANONICAL_PUBLIC_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_PUBLIC_SITE_URL;
  }
}

export function buildPublicSiteUrl(
  path = "/",
  envSiteUrl?: string | null
): string {
  const origin = getPublicSiteOrigin(
    envSiteUrl ??
      (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : null)
  );
  if (!path || path === "/") return origin;

  // Preserve absolute external URLs only if they are http(s) and non-admin.
  if (path.startsWith("http://") || path.startsWith("https://")) {
    try {
      const parsed = new URL(path);
      if (!parsed.hostname.toLowerCase().startsWith("admin.")) {
        return parsed.toString();
      }
    } catch {
      return origin;
    }
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalizedPath}`;
}
