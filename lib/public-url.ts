/**
 * Pure Web/Node-compatible canonical public website URL helpers.
 * Zero `@/` aliases so `node --test` imports directly.
 */

export const CANONICAL_PUBLIC_SITE_URL = "https://lescalevanille.com";
export const CANONICAL_ADMIN_SITE_URL = "https://admin.lescalevanille.com";

export function isDisallowedProductionOrigin(parsed: URL): boolean {
  if (parsed.protocol !== "https:") return true;
  if (parsed.port !== "") return true;

  const host = parsed.hostname.toLowerCase();
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    return true;
  }
  if (host.startsWith("admin.")) return true;
  if (host.endsWith(".workers.dev") || host.endsWith(".pages.dev")) {
    return true;
  }
  return false;
}

function defaultAllowLocalDev(): boolean {
  if (typeof process === "undefined" || process.env.NODE_ENV !== "development") {
    return false;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  }
  return true;
}

export function getPublicSiteOrigin(
  envSiteUrl?: string | null,
  options?: { allowLocalDev?: boolean }
): string {
  const allowLocalDev = options?.allowLocalDev ?? defaultAllowLocalDev();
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
    if (!allowLocalDev && isDisallowedProductionOrigin(parsed)) {
      return CANONICAL_PUBLIC_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_PUBLIC_SITE_URL;
  }
}

export function buildPublicSiteUrl(
  path = "/",
  envSiteUrl?: string | null,
  options?: { allowLocalDev?: boolean }
): string {
  const allowLocalDev = options?.allowLocalDev ?? defaultAllowLocalDev();
  const origin = getPublicSiteOrigin(
    envSiteUrl ??
      (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : null),
    { allowLocalDev }
  );
  if (!path || path === "/") return `${origin}/`;

  // Preserve absolute external URLs only if they are valid and permitted.
  if (path.startsWith("http://") || path.startsWith("https://")) {
    try {
      const parsed = new URL(path);
      if (parsed.hostname.toLowerCase().startsWith("admin.")) {
        return `${origin}/`;
      }
      if (!allowLocalDev && isDisallowedProductionOrigin(parsed)) {
        return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
      return parsed.toString();
    } catch {
      return `${origin}/`;
    }
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalizedPath}`;
}
