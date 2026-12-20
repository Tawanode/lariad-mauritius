/**
 * Cloudflare Workers & Node.js compatible HMAC-SHA256 authentication for Smoobu.
 *
 * Uses Web Crypto API (`crypto.subtle`) and `crypto.randomUUID()` exclusively —
 * zero Node-only `crypto` module imports.
 *
 * Official 7-line canonical request format:
 *   METHOD\nPATH\nSORTED_RFC3986_QUERY\nTIMESTAMP\nNONCE\nSHA256_HEX_BODY\nAPI_KEY
 */

const textEncoder = new TextEncoder();

export function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/**
 * Sorts and RFC-3986 encodes query parameters alphabetically by key (then value).
 */
export function canonicalizeQuery(
  params?: URLSearchParams | Record<string, string | number | boolean | undefined> | string
): string {
  if (!params) return "";

  const pairs: Array<[string, string]> = [];
  if (typeof params === "string") {
    const clean = params.replace(/^\?/, "");
    if (!clean) return "";
    const parsed = new URLSearchParams(clean);
    parsed.forEach((val, key) => pairs.push([key, val]));
  } else if (params instanceof URLSearchParams) {
    params.forEach((val, key) => pairs.push([key, val]));
  } else {
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined) {
        pairs.push([key, String(val)]);
      }
    }
  }

  if (pairs.length === 0) return "";
  pairs.sort(([ka, va], [kb, vb]) => {
    const kCmp = ka.localeCompare(kb);
    return kCmp !== 0 ? kCmp : va.localeCompare(vb);
  });

  return pairs
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function sha256Hex(rawBody = ""): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(rawBody));
  return bytesToHex(new Uint8Array(digest));
}

export interface CanonicalRequestInput {
  method: string;
  path: string;
  sortedQuery: string;
  timestamp: string;
  nonce: string;
  bodyHash: string;
  apiKey: string;
}

export function buildCanonicalRequest(input: CanonicalRequestInput): string {
  return [
    input.method.toUpperCase(),
    input.path,
    input.sortedQuery,
    input.timestamp,
    input.nonce,
    input.bodyHash,
    input.apiKey,
  ].join("\n");
}

export async function signCanonicalRequest(
  canonicalRequest: string,
  apiSecret: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(apiSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(canonicalRequest)
  );
  return bytesToBase64(new Uint8Array(sigBuffer));
}

export function formatUtcTimestamp(date: Date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export interface SignedSmoobuHeaders {
  "X-API-Key": string;
  "X-Timestamp": string;
  "X-Nonce": string;
  "X-Signature": string;
  Accept: "application/json";
}

export async function createSignedSmoobuHeaders(params: {
  method: string;
  path: string;
  query?: URLSearchParams | Record<string, string | number | boolean | undefined> | string;
  rawBody?: string;
  apiKey: string;
  apiSecret: string;
  timestamp?: string;
  nonce?: string;
}): Promise<{
  headers: SignedSmoobuHeaders;
  sortedQuery: string;
  canonicalRequest: string;
  bodyHash: string;
}> {
  const timestamp = params.timestamp ?? formatUtcTimestamp();
  const nonce = params.nonce ?? crypto.randomUUID();
  const sortedQuery = canonicalizeQuery(params.query);
  const bodyHash = await sha256Hex(params.rawBody ?? "");
  const canonicalRequest = buildCanonicalRequest({
    method: params.method,
    path: params.path,
    sortedQuery,
    timestamp,
    nonce,
    bodyHash,
    apiKey: params.apiKey,
  });
  const signature = await signCanonicalRequest(canonicalRequest, params.apiSecret);

  return {
    headers: {
      "X-API-Key": params.apiKey,
      "X-Timestamp": timestamp,
      "X-Nonce": nonce,
      "X-Signature": signature,
      Accept: "application/json",
    },
    sortedQuery,
    canonicalRequest,
    bodyHash,
  };
}
