export const SMOOBU_API_ORIGIN = "https://login.smoobu.com";
export const SMOOBU_API_BASE_URL = "https://login.smoobu.com/api";

export const APPROVED_SMOOBU_BOOKING_HOSTS = new Set([
  "login.smoobu.com",
  "booking.smoobu.com",
]);

export const DEFAULT_SMOOBU_ACCOUNT_ID = "c0000000-0000-4000-8000-000000005001";

export interface SmoobuCredentials {
  apiKey: string;
  apiSecret: string;
  webhookSecret: string | null;
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes("YOUR_SMOOBU_") ||
    trimmed.includes("replace-with-") ||
    trimmed.includes("YOUR_NEW_PROJECT_REF")
  );
}

/**
 * Reads server-only Smoobu credentials from process.env.
 * Never returns secrets to browser environments.
 */
export function getSmoobuCredentials(): SmoobuCredentials | null {
  if (typeof window !== "undefined") return null;
  const apiKey = process.env.SMOOBU_API_KEY?.trim();
  const apiSecret = process.env.SMOOBU_API_SECRET?.trim();
  if (!apiKey || !apiSecret || isPlaceholder(apiKey) || isPlaceholder(apiSecret)) {
    return null;
  }
  const rawWebhook = process.env.SMOOBU_WEBHOOK_SECRET?.trim();
  const webhookSecret = rawWebhook && !isPlaceholder(rawWebhook) ? rawWebhook : null;
  return { apiKey, apiSecret, webhookSecret };
}

/**
 * Validates that a hosted Smoobu booking engine URL uses HTTPS
 * and belongs strictly to an approved Smoobu origin.
 */
export function sanitizeSmoobuBookingUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (!APPROVED_SMOOBU_BOOKING_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates that an embedded Smoobu iframe URL uses HTTPS, an approved Smoobu
 * origin, and contains no unsafe schemes or credentials.
 */
export function sanitizeSmoobuEmbedUrl(url: string | null | undefined): string | null {
  const safe = sanitizeSmoobuBookingUrl(url);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.username || parsed.password) return null;
    if (
      !parsed.pathname.toLowerCase().includes("booking-tool") &&
      !parsed.pathname.toLowerCase().includes("iframe") &&
      parsed.hostname.toLowerCase() !== "booking.smoobu.com"
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Derives an apartment-specific official Smoobu booking-tool iframe endpoint
 * from a validated property-level embed URL and a verified external apartment ID.
 *
 * Examples:
 * - `https://login.smoobu.com/en/booking-tool/iframe/1948116` + `3589667`
 *   -> `https://login.smoobu.com/en/booking-tool/iframe/1948116/3589667`
 * - `https://booking.smoobu.com/9A1948116` + `3589667`
 *   -> `https://booking.smoobu.com/9A1948116?apartmentId=3589667`
 */
export function buildSmoobuEmbedEndpointUrl(
  baseEmbedUrl: string | null | undefined,
  externalApartmentId: string | null | undefined
): string | null {
  const safeBase = sanitizeSmoobuEmbedUrl(baseEmbedUrl);
  if (!safeBase) return null;
  const aptId = externalApartmentId?.trim();
  if (!aptId) return safeBase;
  if (!/^[0-9A-Za-z_-]{1,64}$/.test(aptId)) return null;

  try {
    const parsed = new URL(safeBase);
    const host = parsed.hostname.toLowerCase();
    if (host === "login.smoobu.com" && /\/booking-tool\/iframe\/[0-9]+$/i.test(parsed.pathname)) {
      parsed.pathname = `${parsed.pathname.replace(/\/+$/, "")}/${encodeURIComponent(aptId)}`;
      return parsed.toString();
    }
    if (host === "booking.smoobu.com") {
      parsed.searchParams.set("apartmentId", aptId);
      return parsed.toString();
    }
    return safeBase;
  } catch {
    return null;
  }
}

/**
 * Checks whether a sanitized Smoobu embed URL is an official JSON widget endpoint
 * served by `login.smoobu.com/.../booking-tool/iframe/...` (consumed by BookingToolIframe.js).
 */
export function isSmoobuIframeWidgetEndpoint(url: string | null | undefined): boolean {
  const safe = sanitizeSmoobuEmbedUrl(url);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    return (
      parsed.hostname.toLowerCase() === "login.smoobu.com" &&
      /\/booking-tool\/iframe\/[0-9]+(?:\/[0-9A-Za-z_-]+)?$/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Switches the language segment of an official Smoobu booking-tool iframe
 * endpoint (`/{en|fr}/booking-tool/iframe/...`). Leaves other URLs unchanged.
 */
export function buildSmoobuLocalizedEmbedUrl(
  embedUrl: string | null | undefined,
  locale: "en" | "fr"
): string | null {
  const safe = sanitizeSmoobuEmbedUrl(embedUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (
      parsed.hostname.toLowerCase() === "login.smoobu.com" &&
      /^\/(en|fr)\/booking-tool\/iframe\//i.test(parsed.pathname)
    ) {
      parsed.pathname = parsed.pathname.replace(
        /^\/(en|fr)\/booking-tool\/iframe\//i,
        `/${locale}/booking-tool/iframe/`
      );
      return parsed.toString();
    }
    return safe;
  } catch {
    return safe;
  }
}
