import { describe, it } from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import {
  classifyBookingSource,
  normalizeSmoobuReservation,
} from "./reservation-normalizer.ts";

function bundleModule(entryPoint) {
  const built = esbuild.buildSync({
    entryPoints: [entryPoint],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const encoded = Buffer.from(built.outputFiles[0].text, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

describe("Phase 6B.2 Live Smoobu Payload Compatibility & Deferred Retry-After", () => {
  it("normalizes verified live Booking.com, Direct booking, modification, and blocked shapes", () => {
    const modBooking = normalizeSmoobuReservation({
      id: 777001,
      "reference-id": "BK-LIVE-1",
      type: "modification of booking",
      arrival: "2027-01-12",
      departure: "2027-01-15",
      "created-at": "2026-12-04 22:23",
      modifiedAt: "2026-12-05 09:15:30",
      apartment: { id: 3589667, name: "Vanira Iti" },
      channel: { id: 7296131, channel_id: 14, name: "Booking.com" },
      firstname: "Test",
      lastname: "Guest",
      price: 45000,
      currency: null,
      priceElements: [{ id: 1, currencyCode: "XPF", amount: 45000 }],
      "is-blocked-booking": false,
    });
    assert.ok(modBooking);
    assert.equal(modBooking.status, "modified");
    assert.equal(modBooking.sourceClassification, "booking_com");
    assert.equal(modBooking.currency, "XPF");
    assert.equal(modBooking.externalUpdatedAt, "2026-12-05T09:15:30.000Z");

    const blockedAuto = normalizeSmoobuReservation({
      id: 777002,
      type: "reservation",
      arrival: "2027-01-20",
      departure: "2027-01-22",
      channel: { name: "Blocked channel auto" },
      "is-blocked-booking": true,
    });
    assert.equal(blockedAuto?.status, "blocked");
    assert.equal(blockedAuto?.sourceClassification, "unknown");
    assert.equal(classifyBookingSource("Blocked channel auto", "reservation"), "unknown");
    assert.equal(classifyBookingSource("Direct booking", "reservation"), "manual");
    assert.equal(classifyBookingSource("Smoobu Homepage", "reservation"), "direct_website");
    assert.equal(classifyBookingSource("Booking.com", "reservation"), "booking_com");
  });

  it("aborts immediately and preserves full Retry-After > 15m without retrying early", async () => {
    const { SmoobuClient } = await bundleModule("lib/integrations/smoobu/client.ts");
    let attempts = 0;

    const client = new SmoobuClient({
      credentials: {
        apiKey: "test-key",
        apiSecret: "test-secret",
        webhookSecret: null,
      },
      baseBackoffMs: 1,
      maxRetries: 2,
      fetchFn: async () => {
        attempts += 1;
        return new Response(JSON.stringify({ error: "rate limited" }), {
          status: 429,
          headers: { "Retry-After": "1800" }, // 30 minutes
        });
      },
    });

    await assert.rejects(
      () => client.testConnection(),
      (err) => {
        assert.equal(err.code, "rate_limited");
        assert.equal(err.statusCode, 429);
        assert.equal(err.retryAfterMs, 1_800_000);
        return true;
      }
    );
    assert.equal(attempts, 1, "Must NOT retry inline when Retry-After exceeds inline sleep cap");
  });

  it("validates camelCase modifiedAt in smoobuWebhookPayloadSchema", async () => {
    const { smoobuWebhookPayloadSchema } = await bundleModule("lib/integrations/smoobu/schemas.ts");
    const parsed = smoobuWebhookPayloadSchema.safeParse({
      action: "updateReservation",
      user: 1948116,
      data: { id: 12345, modifiedAt: "2026-12-20 10:00:00" },
    });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.data?.modifiedAt, "2026-12-20 10:00:00");
  });
});
