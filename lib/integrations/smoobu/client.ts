import { createSignedSmoobuHeaders } from "./auth";
import {
  SMOOBU_API_ORIGIN,
  getSmoobuCredentials,
  type SmoobuCredentials,
} from "./config";
import { SmoobuApiError } from "./errors";
import {
  normalizeSmoobuAccommodation,
  normalizeSmoobuAccount,
} from "./normalizers";
import {
  smoobuApartmentsListResponseSchema,
  smoobuBookingSchema,
  smoobuMeResponseSchema,
  smoobuReservationsListResponseSchema,
} from "./schemas";
import type {
  DiscoveredSmoobuAccommodation,
  SmoobuAccountProfile,
} from "./types";

export interface SmoobuClientOptions {
  credentials?: SmoobuCredentials | null;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
}

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BASE_BACKOFF_MS = 250;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(5000, Math.round(seconds * 1000));
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const delta = dateMs - Date.now();
    if (delta >= 0) return Math.min(5000, delta);
  }
  return null;
}

function validateReadPath(path: string): string {
  if (!path.startsWith("/api/") || path.includes("..") || path.includes("://")) {
    throw new SmoobuApiError(
      "invalid_response",
      "Only documented Smoobu /api/* paths are permitted."
    );
  }
  return path;
}

export class SmoobuClient {
  private readonly credentials: SmoobuCredentials | null;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly baseBackoffMs: number;

  constructor(options: SmoobuClientOptions = {}) {
    this.credentials =
      options.credentials === undefined ? getSmoobuCredentials() : options.credentials;
    this.fetchFn = options.fetchFn ?? fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.baseBackoffMs = options.baseBackoffMs ?? DEFAULT_BASE_BACKOFF_MS;
  }

  /**
   * Executes a signed, read-only GET request against the allowlisted Smoobu API origin.
   * Retries ONLY transient idempotent failures (429, 5xx, network timeout), generating
   * a fresh timestamp & UUID v4 nonce on EVERY attempt. Never retries 401/403.
   */
  async getJson(
    path: string,
    query?: Record<string, string | number | boolean | undefined>
  ): Promise<unknown> {
    if (!this.credentials) {
      throw new SmoobuApiError(
        "not_configured",
        "Smoobu API credentials (SMOOBU_API_KEY and SMOOBU_API_SECRET) are not configured on the server."
      );
    }

    const safePath = validateReadPath(path);
    let lastError: SmoobuApiError | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      let retryAfterDelayMs: number | null = null;
      const signed = await createSignedSmoobuHeaders({
        method: "GET",
        path: safePath,
        query,
        rawBody: "",
        apiKey: this.credentials.apiKey,
        apiSecret: this.credentials.apiSecret,
      });

      const url = signed.sortedQuery
        ? `${SMOOBU_API_ORIGIN}${safePath}?${signed.sortedQuery}`
        : `${SMOOBU_API_ORIGIN}${safePath}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await this.fetchFn(url, {
          method: "GET",
          headers: { ...signed.headers },
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (response.status === 401) {
          throw new SmoobuApiError(
            "auth_failed",
            "Smoobu rejected the HMAC authentication headers (401 Unauthorized).",
            { statusCode: 401, retryable: false }
          );
        }

        if (response.status === 403) {
          throw new SmoobuApiError(
            "permission_denied",
            "This Smoobu API key lacks permission for the requested endpoint (403 Forbidden).",
            { statusCode: 403, retryable: false }
          );
        }

        if (response.status === 429) {
          retryAfterDelayMs = parseRetryAfterMs(response.headers.get("retry-after"));
          lastError = new SmoobuApiError(
            "rate_limited",
            "Smoobu API rate limit reached (429 Too Many Requests).",
            {
              statusCode: 429,
              retryable: true,
              ...(retryAfterDelayMs !== null ? { retryAfterMs: retryAfterDelayMs } : {}),
            }
          );
        } else if (response.status >= 500) {
          lastError = new SmoobuApiError(
            "upstream_unavailable",
            `Smoobu API is temporarily unavailable (HTTP ${response.status}).`,
            { statusCode: response.status, retryable: true }
          );
        } else if (!response.ok) {
          throw new SmoobuApiError(
            "invalid_response",
            `Unexpected Smoobu API response status (HTTP ${response.status}).`,
            { statusCode: response.status, retryable: false }
          );
        } else {
          try {
            return await response.json();
          } catch {
            throw new SmoobuApiError(
              "invalid_response",
              "Smoobu returned malformed JSON.",
              { statusCode: response.status, retryable: false }
            );
          }
        }
      } catch (err) {
        clearTimeout(timer);
        if (err instanceof SmoobuApiError) {
          if (!err.retryable) throw err;
          lastError = err;
        } else if (err instanceof Error && err.name === "AbortError") {
          lastError = new SmoobuApiError(
            "timeout",
            `Smoobu API request timed out after ${this.timeoutMs}ms.`,
            { retryable: true }
          );
        } else {
          lastError = new SmoobuApiError(
            "network_error",
            "Network error while contacting Smoobu API.",
            { retryable: true }
          );
        }
      }

      if (attempt < this.maxRetries) {
        const jitter = Math.floor(Math.random() * 60);
        const backoff = retryAfterDelayMs ?? this.baseBackoffMs * Math.pow(2, attempt) + jitter;
        await sleep(backoff);
      }
    }

    throw (
      lastError ??
      new SmoobuApiError(
        "upstream_unavailable",
        "Smoobu API request failed after bounded retries."
      )
    );
  }

  /**
   * Low-risk read-only connection verification using GET /api/me.
   * Does not fetch guest or reservation PII.
   */
  async testConnection(): Promise<SmoobuAccountProfile> {
    const raw = await this.getJson("/api/me");
    const parsed = smoobuMeResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new SmoobuApiError(
        "invalid_response",
        "Smoobu /api/me response did not match the expected contract."
      );
    }
    return normalizeSmoobuAccount(parsed.data);
  }

  /**
   * Read-only accommodation discovery using GET /api/apartments.
   */
  async listAccommodations(): Promise<DiscoveredSmoobuAccommodation[]> {
    const raw = await this.getJson("/api/apartments");
    const parsed = smoobuApartmentsListResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new SmoobuApiError(
        "invalid_response",
        "Smoobu /api/apartments response did not match the expected contract."
      );
    }
    return parsed.data.apartments.map(normalizeSmoobuAccommodation);
  }

  /**
   * Read-only paginated reservation listing using GET /api/reservations.
   * Caps pageSize at Smoobu's documented maximum (100).
   */
  async listReservations(params?: {
    page?: number;
    pageSize?: number;
    arrivalFrom?: string;
    arrivalTo?: string;
    modifiedFrom?: string;
    modifiedTo?: string;
    showCancellation?: boolean;
    excludeBlocked?: boolean;
    includePriceElements?: boolean;
    apartmentId?: string | number;
  }): Promise<{
    page: number;
    pageCount: number;
    totalItems: number;
    bookings: Array<Record<string, unknown>>;
  }> {
    const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 50));
    const raw = await this.getJson("/api/reservations", {
      page: params?.page ?? 1,
      pageSize,
      arrivalFrom: params?.arrivalFrom,
      arrivalTo: params?.arrivalTo,
      modifiedFrom: params?.modifiedFrom,
      modifiedTo: params?.modifiedTo,
      showCancellation: params?.showCancellation ?? true,
      excludeBlocked: params?.excludeBlocked ?? false,
      includePriceElements: params?.includePriceElements ?? true,
      apartmentId: params?.apartmentId,
    });
    const parsed = smoobuReservationsListResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new SmoobuApiError(
        "invalid_response",
        "Smoobu /api/reservations response did not match the expected contract."
      );
    }
    return {
      page: parsed.data.page,
      pageCount: Math.max(1, parsed.data.page_count),
      totalItems: parsed.data.total_items,
      bookings: parsed.data.bookings as Array<Record<string, unknown>>,
    };
  }

  /**
   * Authoritative fetch-on-notification endpoint GET /api/reservations/{id}.
   */
  async getReservationById(
    reservationId: string | number
  ): Promise<Record<string, unknown>> {
    const safeId = encodeURIComponent(String(reservationId).trim());
    if (!safeId || safeId.includes("..")) {
      throw new SmoobuApiError("invalid_response", "Invalid reservation identifier.");
    }
    const raw = await this.getJson(`/api/reservations/${safeId}`, {
      includePriceElements: true,
    });
    const parsed = smoobuBookingSchema.safeParse(raw);
    if (!parsed.success) {
      throw new SmoobuApiError(
        "invalid_response",
        "Smoobu /api/reservations/{id} response did not match the expected contract."
      );
    }
    return parsed.data as Record<string, unknown>;
  }
}

export async function testSmoobuConnection(
  options?: SmoobuClientOptions
): Promise<SmoobuAccountProfile> {
  return new SmoobuClient(options).testConnection();
}

export async function discoverSmoobuAccommodations(
  options?: SmoobuClientOptions
): Promise<DiscoveredSmoobuAccommodation[]> {
  return new SmoobuClient(options).listAccommodations();
}
