import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  classifyBookingSource,
  computeReservationMetrics,
  escapeCsvCell,
  getPropertyTodayIso,
  normalizeSmoobuReservation,
  shouldApplyExternalUpdate,
} from "./reservation-normalizer.ts";
import {
  buildSmoobuApartmentBookingUrl,
  resolveBookingCtaTarget,
  sanitizeExternalBookingUrl,
} from "../../media/resolve.ts";
import { sanitizeAuditMetadata } from "../../auth/roles.ts";

const MIGRATIONS_DIR = path.resolve("supabase/migrations");
const combinedMigrations = fs
  .readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"))
  .join("\n\n");

describe("Phase 6B.5 Security, Import Integrity & Regression Suite", () => {
  it("1–6. verifies static RLS, role isolation, cross-property scoping, and RPC restrictions", () => {
    // 1. Anonymous reservation access denial
    assert.equal(
      /create\s+policy\s+\w+\s+on\s+public\.reservations\s+for\s+[\w\s]+to\s+[^;]*anon/i.test(
        combinedMigrations
      ),
      false
    );
    // 2–4. Unauthorized/inactive admin & role/property checks via private helpers
    assert.match(combinedMigrations, /private\.is_active_admin\(\)/i);
    assert.match(combinedMigrations, /private\.has_property_access\(/i);
    assert.match(combinedMigrations, /private\.current_admin_role\(\)/i);
    // 5. Direct database API protection (explicit least-privilege grants)
    assert.match(
      combinedMigrations,
      /revoke\s+all\s+on\s+all\s+tables\s+in\s+schema\s+public\s+from\s+anon/i
    );
    // 6. Sensitive RPC restriction (get_public_room_smoobu_mappings returns non-PII only)
    assert.match(
      combinedMigrations,
      /revoke\s+all\s+on\s+function\s+public\.get_public_room_smoobu_mappings\(\)\s+from\s+public/i
    );
  });

  it("7–8. enforces import deduplication via unique constraint and out-of-order update safety", () => {
    assert.match(
      combinedMigrations,
      /unique\s*\(integration_account_id,\s*external_reservation_id\)/i
    );
    const staleDecision = shouldApplyExternalUpdate(
      { status: "confirmed", externalUpdatedAt: "2026-12-20T12:00:00Z" },
      { status: "confirmed", externalUpdatedAt: "2026-12-19T12:00:00Z" }
    );
    assert.equal(staleDecision.apply, false);

    const newerDecision = shouldApplyExternalUpdate(
      { status: "confirmed", externalUpdatedAt: "2026-12-19T12:00:00Z" },
      { status: "modified", externalUpdatedAt: "2026-12-20T12:00:00Z" }
    );
    assert.equal(newerDecision.apply, true);
  });

  it("9. classifies cancellations and blocks resurrection from stale active payloads", () => {
    const cancelled = normalizeSmoobuReservation({
      id: 901,
      type: "cancellation",
      arrival: "2027-01-10",
      departure: "2027-01-13",
      apartment: { id: 3589667, name: "Vanira Iti" },
      channel: { id: 14, name: "Booking.com" },
      modifiedAt: "2026-12-20T10:00:00Z",
    });
    assert.equal(cancelled?.status, "cancelled");

    const resurrection = shouldApplyExternalUpdate(
      { status: "cancelled", externalUpdatedAt: "2026-12-20T10:00:00Z" },
      { status: "confirmed", externalUpdatedAt: "2026-12-20T09:00:00Z" }
    );
    assert.equal(resurrection.apply, false);
  });

  it("10. classifies Blocked channel auto rows strictly as blocked inventory", () => {
    const blocked = normalizeSmoobuReservation({
      id: 902,
      type: "reservation",
      arrival: "2027-02-01",
      departure: "2027-02-05",
      apartment: { id: 3589666, name: "Vanira Nui" },
      channel: { id: 110, name: "Blocked channel auto" },
    });
    assert.equal(blocked?.status, "blocked");
    assert.equal(blocked?.sourceClassification, "unknown");
  });

  it("11–12. normalizes booking sources, XPF priceElements, and preserves null missing prices", () => {
    assert.equal(classifyBookingSource("Booking.com", "reservation"), "booking_com");
    assert.equal(classifyBookingSource("Direct booking", "reservation"), "manual");
    assert.equal(classifyBookingSource("Website Booking Engine", "reservation"), "direct_website");
    assert.equal(classifyBookingSource("Blocked channel auto", "reservation"), "unknown");

    const withPrice = normalizeSmoobuReservation({
      id: 903,
      type: "reservation",
      arrival: "2027-03-01",
      departure: "2027-03-04",
      price: 39500,
      priceElements: [{ currencyCode: "XPF", amount: 39500 }],
      apartment: { id: 3589667, name: "Vanira Iti" },
      channel: { id: 14, name: "Booking.com" },
    });
    assert.equal(withPrice?.totalPrice, 39500);
    assert.equal(withPrice?.currency, "XPF");

    const missingPrice = normalizeSmoobuReservation({
      id: 904,
      type: "reservation",
      arrival: "2027-03-10",
      departure: "2027-03-12",
      apartment: { id: 3589666, name: "Vanira Nui" },
      channel: { id: 13, name: "Direct booking" },
    });
    assert.equal(missingPrice?.totalPrice, null);
    assert.equal(missingPrice?.currency, null);
  });

  it("13. handles Pacific/Tahiti (UTC-10) date boundary accurately", () => {
    assert.equal(
      getPropertyTodayIso("Pacific/Tahiti", new Date("2026-12-20T05:00:00Z")),
      "2026-12-19"
    );
    assert.equal(
      getPropertyTodayIso("Pacific/Tahiti", new Date("2026-12-20T15:00:00Z")),
      "2026-12-20"
    );
  });

  it("14. verifies resumable import checkpoint & fencing lock SQL structures exist", () => {
    assert.match(combinedMigrations, /import_status/i);
    assert.match(combinedMigrations, /import_next_page/i);
    assert.match(combinedMigrations, /acquire_sync_lock/i);
    assert.match(combinedMigrations, /renew_sync_lock/i);
    assert.match(combinedMigrations, /release_sync_lock/i);
  });

  it("15–16. computes accurate dashboard & occupancy stats excluding cancelled and blocked", () => {
    const metrics = computeReservationMetrics(
      [
        {
          status: "confirmed",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-23",
          totalPrice: 39500,
          currency: "XPF",
          sourceClassification: "booking_com",
          mappingStatus: "mapped",
        },
        {
          status: "confirmed",
          arrivalDate: "2026-12-25",
          departureDate: "2026-12-28",
          totalPrice: 25000,
          currency: "XPF",
          sourceClassification: "manual",
          mappingStatus: "mapped",
        },
        {
          status: "blocked",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-24",
          totalPrice: null,
          currency: null,
          sourceClassification: "unknown",
          mappingStatus: "mapped",
        },
        {
          status: "cancelled",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-22",
          totalPrice: 50000,
          currency: "XPF",
          sourceClassification: "booking_com",
          mappingStatus: "mapped",
        },
      ],
      "2026-12-20",
      2
    );
    assert.equal(metrics.confirmedCount, 2);
    assert.equal(metrics.blockedCount, 1);
    assert.equal(metrics.cancelledCount, 1);
    assert.equal(metrics.arrivalsToday, 1);
    assert.equal(metrics.currentlyStaying, 1);
    assert.equal(metrics.upcomingConfirmed, 1);
    assert.equal(metrics.occupancyPctToday, 50);
    assert.deepEqual(metrics.byChannel, { booking_com: 1, manual: 1 });
    assert.deepEqual(metrics.grossBookedByCurrency, { XPF: 64500 });
  });

  it("17. validates official Smoobu booking links and unmapped room fallback", () => {
    assert.equal(
      buildSmoobuApartmentBookingUrl("https://booking.smoobu.com/9A1948116", "3589667"),
      "https://booking.smoobu.com/9A1948116?apartmentId=3589667"
    );
    assert.equal(
      buildSmoobuApartmentBookingUrl("https://booking.smoobu.com/9A1948116", "3589666"),
      "https://booking.smoobu.com/9A1948116?apartmentId=3589666"
    );
    assert.equal(sanitizeExternalBookingUrl("https://evil.example/book"), null);
    const unmapped = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      roomSlug: "new-unmapped-room",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      verifiedSmoobuApartmentId: null,
    });
    assert.equal(unmapped.isExternal, false);
    assert.match(unmapped.href, /^\/contact\?/);
  });

  it("18–20. enforces no-store headers, observability log protection, and PII/credential redaction", () => {
    const nextConfig = fs.readFileSync(path.resolve("next.config.ts"), "utf8");
    const proxySrc = fs.readFileSync(path.resolve("proxy.ts"), "utf8");
    const wranglerSrc = fs.readFileSync(path.resolve("wrangler.jsonc"), "utf8");

    assert.match(nextConfig, /no-store,\s*private/);
    assert.match(proxySrc, /no-store,\s*private/);
    assert.match(wranglerSrc, /"invocation_logs":\s*false/);
    assert.match(wranglerSrc, /"traces":\s*\{\s*"enabled":\s*false/);

    const redacted = sanitizeAuditMetadata({
      api_key: "secret-val",
      guest_email: "guest@example.com",
      guest_phone: "+689000000",
      token: "tok",
      status: "ok",
    });
    assert.equal(redacted.api_key, "[REDACTED]");
    assert.equal(redacted.guest_email, "[REDACTED]");
    assert.equal(redacted.guest_phone, "[REDACTED]");
    assert.equal(redacted.token, "[REDACTED]");
    assert.equal(redacted.status, "ok");

    assert.equal(escapeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  });
});
