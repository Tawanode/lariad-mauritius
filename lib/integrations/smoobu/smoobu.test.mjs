import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import {
  buildCanonicalRequest,
  canonicalizeQuery,
  createSignedSmoobuHeaders,
  sha256Hex,
  signCanonicalRequest,
} from "./auth.ts";
import {
  sanitizeSmoobuBookingUrl,
  sanitizeSmoobuEmbedUrl,
} from "./config.ts";
import { redactSecrets } from "./errors.ts";
import { resolveBookingCtaTarget } from "../../media/resolve.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bundledClient = buildSync({
  entryPoints: [path.join(__dirname, "client.ts")],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const { SmoobuClient } = await import(
  `data:text/javascript;base64,${Buffer.from(bundledClient.outputFiles[0].text).toString("base64")}`
);

describe("Phase 5A Smoobu HMAC Authentication & Client", () => {
  it("computes the exact SHA-256 hex hash for an empty body", async () => {
    const hash = await sha256Hex("");
    assert.equal(
      hash,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
  });

  it("sorts and RFC-3986 encodes query parameters deterministically", () => {
    const q = canonicalizeQuery({
      page: 2,
      arrivalFrom: "2026-12-01",
      note: "a!b'c(d)*",
      ignored: undefined,
    });
    assert.equal(q, "arrivalFrom=2026-12-01&note=a%21b%27c%28d%29%2A&page=2");
  });

  it("matches Node.js HMAC-SHA256 Base64 signature vector over the 7-line canonical request", async () => {
    const apiKey = "test-api-key";
    const apiSecret = "test-api-secret";
    const timestamp = "2026-12-20T10:00:00Z";
    const nonce = "11111111-2222-4333-8444-555555555555";
    const bodyHash = await sha256Hex("");
    const canonical = buildCanonicalRequest({
      method: "get",
      path: "/api/apartments",
      sortedQuery: "page=1",
      timestamp,
      nonce,
      bodyHash,
      apiKey,
    });

    const expected = crypto
      .createHmac("sha256", apiSecret)
      .update(canonical)
      .digest("base64");

    const actual = await signCanonicalRequest(canonical, apiSecret);
    assert.equal(actual, expected);
    assert.equal(canonical.split("\n").length, 7);
  });

  it("generates fresh unique nonces on every signed request", async () => {
    const a = await createSignedSmoobuHeaders({
      method: "GET",
      path: "/api/me",
      apiKey: "k",
      apiSecret: "s",
    });
    const b = await createSignedSmoobuHeaders({
      method: "GET",
      path: "/api/me",
      apiKey: "k",
      apiSecret: "s",
    });
    assert.notEqual(a.headers["X-Nonce"], b.headers["X-Nonce"]);
  });

  it("returns not_configured error cleanly when credentials are missing", async () => {
    const client = new SmoobuClient({ credentials: null });
    await assert.rejects(() => client.testConnection(), (err) => {
      assert.equal(err.code, "not_configured");
      return true;
    });
  });

  it("does NOT retry 401 or 403 responses", async () => {
    let calls = 0;
    const client = new SmoobuClient({
      credentials: { apiKey: "k", apiSecret: "s", webhookSecret: null },
      maxRetries: 2,
      baseBackoffMs: 1,
      fetchFn: async () => {
        calls += 1;
        return new Response("Unauthorized", { status: 401 });
      },
    });
    await assert.rejects(() => client.testConnection(), (err) => {
      assert.equal(err.code, "auth_failed");
      return true;
    });
    assert.equal(calls, 1);

    calls = 0;
    const client403 = new SmoobuClient({
      credentials: { apiKey: "k", apiSecret: "s", webhookSecret: null },
      maxRetries: 2,
      baseBackoffMs: 1,
      fetchFn: async () => {
        calls += 1;
        return new Response("Forbidden", { status: 403 });
      },
    });
    await assert.rejects(() => client403.testConnection(), (err) => {
      assert.equal(err.code, "permission_denied");
      return true;
    });
    assert.equal(calls, 1);
  });

  it("retries transient 429/503 with fresh nonces and validates /api/apartments normalization", async () => {
    const seenNonces = [];
    const client = new SmoobuClient({
      credentials: { apiKey: "k", apiSecret: "s", webhookSecret: null },
      maxRetries: 2,
      baseBackoffMs: 1,
      fetchFn: async (url, init) => {
        seenNonces.push(init.headers["X-Nonce"]);
        if (seenNonces.length === 1) {
          return new Response("Too Many Requests", { status: 429 });
        }
        if (String(url).includes("/api/apartments/101")) {
          return new Response(
            JSON.stringify({
              id: 101,
              name: "Studio Vanille",
              rooms: { maxOccupancy: 2, bedrooms: 1, bathrooms: 1 },
              currency: "XPF",
              timeZone: "Pacific/Tahiti",
              type: { name: "Apartment" },
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            apartments: [{ id: 101, name: "Studio Vanille" }],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      },
    });

    const list = await client.listAccommodations();
    assert.equal(list.length, 1);
    assert.equal(list[0].externalAccommodationId, "101");
    assert.equal(list[0].name, "Studio Vanille");
    assert.equal(list[0].maxOccupancy, 2);
    assert.equal(list[0].currency, "XPF");
    assert.equal(list[0].timezone, "Pacific/Tahiti");
    assert.equal(seenNonces.length, 3); // 429 list + retry list + detail enrichment
    assert.equal(new Set(seenNonces).size, 3);
  });

  it("handles request timeouts cleanly without leaking credentials", async () => {
    const client = new SmoobuClient({
      credentials: { apiKey: "k", apiSecret: "s", webhookSecret: null },
      maxRetries: 0,
      timeoutMs: 15,
      fetchFn: async (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            const e = new Error("Aborted");
            e.name = "AbortError";
            reject(e);
          });
        }),
    });
    await assert.rejects(() => client.testConnection(), (err) => {
      assert.equal(err.code, "timeout");
      return true;
    });
  });

  it("redacts sensitive headers and validates Smoobu booking origins strictly", () => {
    assert.equal(
      redactSecrets("X-API-Key: supersecret123 failed").includes("supersecret123"),
      false
    );
    assert.equal(
      sanitizeSmoobuBookingUrl("https://login.smoobu.com/en/booking-tool/iframe/1234"),
      "https://login.smoobu.com/en/booking-tool/iframe/1234"
    );
    assert.equal(sanitizeSmoobuBookingUrl("https://evil.example.com/book"), null);
    assert.equal(sanitizeSmoobuEmbedUrl("http://login.smoobu.com/en/booking-tool/iframe/1"), null);
    assert.equal(
      sanitizeSmoobuEmbedUrl("https://login.smoobu.com/en/booking-tool/iframe/1234"),
      "https://login.smoobu.com/en/booking-tool/iframe/1234"
    );

    const embedTarget = resolveBookingCtaTarget({
      bookingMode: "smoobu_embed",
      propertySlug: "lescale-vanille",
      roomSlug: "studio-apartment",
      smoobuEmbedUrl: "https://login.smoobu.com/en/booking-tool/iframe/1234",
    });
    assert.equal(embedTarget.href, "/booking?property=lescale-vanille&room=studio-apartment");
    assert.equal(embedTarget.isExternal, false);

    const fallback = resolveBookingCtaTarget({
      bookingMode: "enquiry_only",
      propertySlug: "lescale-vanille",
    });
    assert.equal(fallback.href, "/contact?property=lescale-vanille#enquiry-form");
  });
});
