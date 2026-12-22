import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getPublicSiteOrigin } from "../public-url";
import { buildAlternatePaths } from "../i18n/config";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_MAX_BATCH_SIZE = 10000;
export const INDEXNOW_DEFAULT_BATCH_SIZE = 100;

const INDEXNOW_KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;

/**
 * Private / transactional / non-indexable route prefixes that must NEVER be
 * submitted to IndexNow under any circumstance.
 */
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

export interface IndexNowConfig {
  key: string;
  host: string;
  keyLocation: string;
  endpoint: string;
}

export interface IndexNowBatchResult {
  batchIndex: number;
  urlCount: number;
  status: number | null;
  ok: boolean;
  attempts: number;
  error?: string;
}

export interface IndexNowSubmitResult {
  ok: boolean;
  skipped: boolean;
  reason?: string;
  submittedCount: number;
  rejectedCount: number;
  batches: IndexNowBatchResult[];
}

export interface IndexNowSubmitOptions {
  /** Override key (used in tests). Defaults to `process.env.INDEXNOW_KEY`. */
  key?: string | null;
  /** Override endpoint (used in tests). Defaults to IndexNow API endpoint. */
  endpoint?: string;
  /** Max URLs per HTTP request (defaults to 100, capped at 10,000). */
  batchSize?: number;
  /** Maximum retries for transient failures (429 / 5xx / network error). */
  maxRetries?: number;
  /** Base backoff delay in ms (doubled per retry). */
  retryBaseDelayMs?: number;
  /** Per-request timeout in ms. */
  timeoutMs?: number;
  /** Custom fetch implementation for tests. */
  fetchImpl?: typeof fetch;
  /** Optional logger label for operational observability (never logs PII). */
  context?: string;
}

export function isValidIndexNowKey(key: string | null | undefined): key is string {
  if (!key) return false;
  return INDEXNOW_KEY_PATTERN.test(key.trim());
}

export function getIndexNowConfig(
  keyOverride?: string | null,
  endpointOverride?: string
): IndexNowConfig | null {
  const rawKey = (
    keyOverride ??
    (typeof process !== "undefined" ? process.env.INDEXNOW_KEY : undefined) ??
    ""
  ).trim();

  if (!isValidIndexNowKey(rawKey)) {
    return null;
  }

  const origin = getPublicSiteOrigin(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    { allowLocalDev: false }
  );
  const parsedOrigin = new URL(origin);

  return {
    key: rawKey,
    host: parsedOrigin.hostname,
    keyLocation: `${origin}/${rawKey}.txt`,
    endpoint: endpointOverride ?? INDEXNOW_ENDPOINT,
  };
}

/**
 * Checks whether a normalized pathname is safe and indexable for IndexNow.
 */
export function isIndexNowAllowedPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  for (const blocked of BLOCKED_PATH_PREFIXES) {
    if (lower === blocked || lower.startsWith(`${blocked}/`)) {
      return false;
    }
  }
  if (lower.includes("/preview") || lower.includes("/draft")) {
    return false;
  }
  if (lower.endsWith(".json") || lower.endsWith(".txt")) {
    return false;
  }
  return true;
}

/**
 * Expands a list of public site paths (e.g. `/rooms`, `/properties/lescale-vanille`)
 * into deduplicated absolute canonical EN & FR HTTPS URLs.
 */
export function expandBilingualCanonicalUrls(paths: string[]): string[] {
  const origin = getPublicSiteOrigin(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    { allowLocalDev: false }
  );
  const out = new Set<string>();

  for (const raw of paths) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.origin !== origin) continue;
        const alts = buildAlternatePaths(parsed.pathname);
        if (isIndexNowAllowedPath(alts.en)) out.add(`${origin}${alts.en}`);
        if (isIndexNowAllowedPath(alts.fr)) out.add(`${origin}${alts.fr}`);
      } catch {
        continue;
      }
      continue;
    }
    const alts = buildAlternatePaths(trimmed);
    if (isIndexNowAllowedPath(alts.en)) out.add(`${origin}${alts.en}`);
    if (isIndexNowAllowedPath(alts.fr)) out.add(`${origin}${alts.fr}`);
  }

  return Array.from(out);
}

/**
 * Strictly filters, normalizes, and deduplicates URLs before submission to
 * IndexNow. Blocks non-HTTPS, off-origin hosts, query strings, hashes, and
 * private/booking/admin/API/draft/preview/staging paths.
 */
export function normalizeAndFilterIndexNowUrls(
  urls: string[]
): { accepted: string[]; rejectedCount: number } {
  const origin = getPublicSiteOrigin(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    { allowLocalDev: false }
  );
  const seen = new Set<string>();
  let rejectedCount = 0;

  for (const raw of urls) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) {
      rejectedCount++;
      continue;
    }

    let candidate: URL;
    try {
      candidate = /^https?:\/\//i.test(trimmed)
        ? new URL(trimmed)
        : new URL(trimmed.startsWith("/") ? trimmed : `/${trimmed}`, origin);
    } catch {
      rejectedCount++;
      continue;
    }

    if (
      candidate.protocol !== "https:" ||
      candidate.origin !== origin ||
      candidate.search !== "" ||
      candidate.hash !== "" ||
      !isIndexNowAllowedPath(candidate.pathname)
    ) {
      rejectedCount++;
      continue;
    }

    const normalizedPath =
      candidate.pathname === "/" ? "/" : candidate.pathname.replace(/\/+$/, "");
    seen.add(`${origin}${normalizedPath}`);
  }

  return { accepted: Array.from(seen), rejectedCount };
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Submits one or more canonical public URLs to IndexNow in safe batches with
 * bounded retries. Never throws so CMS publishing workflows are never blocked.
 */
export async function submitUrlsToIndexNow(
  urls: string[],
  options: IndexNowSubmitOptions = {}
): Promise<IndexNowSubmitResult> {
  const config = getIndexNowConfig(options.key, options.endpoint);
  if (!config) {
    return {
      ok: false,
      skipped: true,
      reason: "indexnow_key_not_configured",
      submittedCount: 0,
      rejectedCount: 0,
      batches: [],
    };
  }

  const { accepted, rejectedCount } = normalizeAndFilterIndexNowUrls(urls);
  if (accepted.length === 0) {
    return {
      ok: true,
      skipped: true,
      reason: "no_eligible_public_urls",
      submittedCount: 0,
      rejectedCount,
      batches: [],
    };
  }

  const batchSize = Math.min(
    INDEXNOW_MAX_BATCH_SIZE,
    Math.max(1, options.batchSize ?? INDEXNOW_DEFAULT_BATCH_SIZE)
  );
  const maxRetries = Math.max(0, options.maxRetries ?? 2);
  const retryBaseDelayMs = Math.max(0, options.retryBaseDelayMs ?? 300);
  const timeoutMs = Math.max(500, options.timeoutMs ?? 5000);
  const fetchFn = options.fetchImpl ?? fetch;

  const batches: IndexNowBatchResult[] = [];
  let submittedCount = 0;

  for (let i = 0; i < accepted.length; i += batchSize) {
    const urlList = accepted.slice(i, i + batchSize);
    const batchIndex = Math.floor(i / batchSize);
    let attempts = 0;
    let lastStatus: number | null = null;
    let lastError: string | undefined;
    let batchOk = false;

    const payload = JSON.stringify({
      host: config.host,
      key: config.key,
      keyLocation: config.keyLocation,
      urlList,
    });

    while (attempts <= maxRetries) {
      attempts++;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetchFn(config.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json; charset=utf-8",
          },
          body: payload,
          signal: controller.signal,
        });
        lastStatus = response.status;

        if (response.status === 200 || response.status === 202) {
          batchOk = true;
          submittedCount += urlList.length;
          lastError = undefined;
          break;
        }

        lastError = `HTTP ${response.status}`;
        if (!isRetryableStatus(response.status) || attempts > maxRetries) {
          break;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (attempts > maxRetries) {
          break;
        }
      } finally {
        clearTimeout(timer);
      }

      await delay(retryBaseDelayMs * 2 ** (attempts - 1));
    }

    batches.push({
      batchIndex,
      urlCount: urlList.length,
      status: lastStatus,
      ok: batchOk,
      attempts,
      ...(lastError ? { error: lastError } : {}),
    });
  }

  const allOk = batches.every((b) => b.ok);
  console.log(
    JSON.stringify({
      event: allOk ? "indexnow_submit_ok" : "indexnow_submit_partial_or_failed",
      context: options.context ?? "cms",
      submittedCount,
      rejectedCount,
      batchCount: batches.length,
      statuses: batches.map((b) => b.status),
    })
  );

  return {
    ok: allOk,
    skipped: false,
    submittedCount,
    rejectedCount,
    batches,
  };
}

/**
 * Schedules a non-blocking IndexNow submission for affected EN/FR canonical
 * URLs. Uses Cloudflare Workers `ctx.waitUntil(...)` when available so network
 * retries complete reliably in the background without increasing CMS publish
 * response times or ever failing/rolling back a successful CMS update.
 */
export function notifyIndexNowPaths(
  paths: string[],
  context: string
): void {
  const work = (async () => {
    try {
      const urls = expandBilingualCanonicalUrls(paths);
      await submitUrlsToIndexNow(urls, { context });
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "indexnow_notify_error",
          context,
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  })();

  try {
    const cf = getCloudflareContext({ async: false });
    if (cf?.ctx && typeof cf.ctx.waitUntil === "function") {
      cf.ctx.waitUntil(work);
      return;
    }
  } catch {
    // Running outside Cloudflare Workers (e.g. local Next.js dev/build).
  }

  void work;
}
