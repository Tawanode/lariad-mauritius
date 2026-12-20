/**
 * Pure Web-API-only hostname separation rules for public vs admin subdomain.
 * Zero `@/` aliases so Node `--test` imports directly.
 */

export type HostAccessDecision =
  | { action: "allow" }
  | { action: "reject_404" }
  | { action: "redirect"; location: string; status: 307 }
  | { action: "redirect_public"; pathname: string; status: 301 | 308 };

export function normalizeHostname(hostHeader: string | null | undefined): string {
  if (!hostHeader) return "";
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return "";
  // Strip IPv6 brackets not used here or trailing :port
  const noPort = trimmed.replace(/:\d+$/, "");
  return noPort;
}

function isAdminPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/")
  );
}

function isMachineEndpoint(pathname: string): boolean {
  return (
    pathname.startsWith("/api/webhooks/") ||
    pathname === "/api/webhooks" ||
    pathname.startsWith("/api/cron/")
  );
}

export function evaluateHostAccess(input: {
  requestHostname: string;
  pathname: string;
  publicHost: string | null;
  adminHost: string | null;
}): HostAccessDecision {
  const { pathname, publicHost, adminHost } = input;
  const reqHost = normalizeHostname(input.requestHostname);

  // Single-host mode (local dev before distinct public/admin URLs are configured)
  if (!publicHost || !adminHost || publicHost === adminHost) {
    return { action: "allow" };
  }

  const pub = normalizeHostname(publicHost);
  const adm = normalizeHostname(adminHost);

  if (reqHost === pub) {
    if (isAdminPath(pathname)) {
      return { action: "reject_404" };
    }
    return { action: "allow" };
  }

  if (reqHost === `www.${pub}`) {
    if (isAdminPath(pathname)) {
      return { action: "reject_404" };
    }
    return { action: "redirect_public", pathname, status: 301 };
  }

  if (reqHost === adm) {
    if (pathname === "/") {
      return { action: "redirect", location: "/admin", status: 307 };
    }
    if (isAdminPath(pathname) || pathname === "/api/health") {
      return { action: "allow" };
    }
    if (isMachineEndpoint(pathname)) {
      return { action: "reject_404" };
    }
    return { action: "redirect_public", pathname, status: 308 };
  }

  // Unrecognized hostnames must never expose admin routes or privileged admin APIs
  if (isAdminPath(pathname)) {
    return { action: "reject_404" };
  }
  return { action: "allow" };
}

export function isSameOriginAllowed(
  originHeader: string | null,
  requestHostHeader: string | null
): boolean {
  if (!originHeader) return true;
  try {
    const originHost = normalizeHostname(new URL(originHeader).host);
    const reqHost = normalizeHostname(requestHostHeader);
    return Boolean(originHost && reqHost && originHost === reqHost);
  } catch {
    return false;
  }
}
