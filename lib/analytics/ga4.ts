/**
 * Pure Web/Node-compatible Google Analytics 4 (GA4) helpers and privacy guards.
 * Zero React/DOM imports so `node --test` imports directly.
 */

export const DEFAULT_GA_MEASUREMENT_ID = "G-Z7BFL4TVM9";
export const CONSENT_STORAGE_KEY = "lev_analytics_consent_v1";
export const CONSENT_OPEN_EVENT = "lev:open-cookie-preferences";

export type AnalyticsConsentChoice = "accepted" | "rejected";

const GA_ID_PATTERN = /^G-[A-Z0-9]{6,20}$/;

const ALLOWED_PUBLIC_HOSTS = new Set([
  "lescalevanille.com",
  "www.lescalevanille.com",
]);

const BLOCKED_PATH_PREFIXES = [
  "/admin",
  "/api",
  "/booking",
  "/fr/booking",
  "/preview",
  "/staging",
  "/draft",
  "/_next",
];

const SAFE_EVENT_PARAM_KEYS = new Set([
  "language",
  "page_path",
  "page_location",
  "page_referrer",
  "page_title",
  "property_slug",
  "room_slug",
  "cta_placement",
  "enquiry_type",
  "percent_scrolled",
  "from_language",
  "to_language",
  "transport_type",
]);

export function resolveGaMeasurementId(rawId?: string | null): string | null {
  const candidate = (rawId ?? "").trim().toUpperCase();
  if (!candidate) return null;
  return GA_ID_PATTERN.test(candidate) ? candidate : null;
}

export function isAnalyticsAllowedHost(hostname: string | null | undefined): boolean {
  if (!hostname) return false;
  return ALLOWED_PUBLIC_HOSTS.has(hostname.trim().toLowerCase());
}

export function isAnalyticsAllowedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const lower = pathname.split("?")[0].split("#")[0].toLowerCase();
  for (const prefix of BLOCKED_PATH_PREFIXES) {
    if (lower === prefix || lower.startsWith(`${prefix}/`)) {
      return false;
    }
  }
  if (lower.includes("/preview") || lower.includes("/draft")) {
    return false;
  }
  return true;
}

/**
 * Strips all query parameters and hash fragments so arbitrary params, booking
 * tokens, or user inputs are never transmitted to GA4.
 */
export function sanitizePagePath(pathname: string | null | undefined): string {
  const raw = (pathname ?? "/").split("?")[0].split("#")[0].trim();
  if (!raw || !raw.startsWith("/")) return "/";
  return raw === "/" ? "/" : raw.replace(/\/+$/, "");
}

/**
 * Keeps only safe origin+pathname for referrers; drops query strings, hashes,
 * and private/admin/booking referrers.
 */
export function sanitizeReferrer(referrer: string | null | undefined): string | undefined {
  if (!referrer) return undefined;
  try {
    const parsed = new URL(referrer);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return undefined;
    }
    if (
      parsed.hostname.toLowerCase().startsWith("admin.") ||
      !isAnalyticsAllowedPath(parsed.pathname)
    ) {
      return undefined;
    }
    return `${parsed.origin}${sanitizePagePath(parsed.pathname)}`;
  } catch {
    return undefined;
  }
}

/**
 * Strictly allowlists safe analytics event parameters and drops any unknown or
 * potentially sensitive values (names, emails, phones, tokens, URLs, etc.).
 */
export function sanitizeEventParams(
  params: Record<string, unknown>
): Record<string, string | number> {
  const safe: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!SAFE_EVENT_PARAM_KEYS.has(key)) continue;
    if (typeof value === "number" && Number.isFinite(value)) {
      safe[key] = value;
    } else if (typeof value === "string") {
      const cleaned = value.trim().slice(0, 120);
      if (cleaned) safe[key] = cleaned;
    }
  }
  return safe;
}

export function getDefaultDeniedConsent() {
  return {
    analytics_storage: "denied" as const,
    ad_storage: "denied" as const,
    ad_user_data: "denied" as const,
    ad_personalization: "denied" as const,
  };
}

/**
 * Only analytics_storage may be granted; all advertising signals remain denied.
 */
export function getGrantedAnalyticsConsent() {
  return {
    analytics_storage: "granted" as const,
    ad_storage: "denied" as const,
    ad_user_data: "denied" as const,
    ad_personalization: "denied" as const,
  };
}

export function extractLocaleFromPath(pathname: string): "en" | "fr" {
  const clean = sanitizePagePath(pathname);
  return clean === "/fr" || clean.startsWith("/fr/") ? "fr" : "en";
}

/**
 * Extracts public property and room slugs from canonical EN/FR routes for
 * `view_property` and `view_room` events.
 */
export function parseEntityFromPath(pathname: string): {
  propertySlug: string | null;
  roomSlug: string | null;
} {
  const clean = sanitizePagePath(pathname);
  const withoutLocale =
    clean === "/fr"
      ? "/"
      : clean.startsWith("/fr/")
        ? clean.slice(3)
        : clean;

  const roomMatch = withoutLocale.match(
    /^\/properties\/([^/]+)\/rooms\/([^/]+)$/
  );
  if (roomMatch) {
    return { propertySlug: roomMatch[1], roomSlug: roomMatch[2] };
  }

  const propMatch = withoutLocale.match(/^\/properties\/([^/]+)$/);
  if (propMatch) {
    return { propertySlug: propMatch[1], roomSlug: null };
  }

  return { propertySlug: null, roomSlug: null };
}

/**
 * Fixed XPF/EUR parity (1 EUR = 119.33174 XPF) for future verified purchase
 * revenue tracking because GA4 does not natively support XPF.
 */
export const FIXED_XPF_PER_EUR = 119.33174;

export function convertXpfToEur(amountXpf: number): number {
  if (!Number.isFinite(amountXpf) || amountXpf <= 0) return 0;
  return Number((amountXpf / FIXED_XPF_PER_EUR).toFixed(2));
}
