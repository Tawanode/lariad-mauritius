import { describe, it } from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import {
  buildWebhookEventKey,
  classifyBookingSource,
  computeReservationMetrics,
  escapeCsvCell,
  getPropertyTodayIso,
  normalizeSmoobuReservation,
  shouldApplyExternalUpdate,
} from "./reservation-normalizer.ts";

// Bundle schemas.ts in-memory to exercise Zod schema validation under Node --test
function loadSchemasModule() {
  const built = esbuild.buildSync({
    entryPoints: ["lib/integrations/smoobu/schemas.ts"],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const code = built.outputFiles[0].text;
  const encoded = Buffer.from(code, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

describe("Phase 5B Smoobu Reservation Normalization & Safety Logic", () => {
  it("classifies Booking.com, Airbnb, Direct Website, Manual, Other, and Unknown sources accurately", () => {
    assert.equal(classifyBookingSource("Booking.com", "reservation"), "booking_com");
    assert.equal(classifyBookingSource("bookingcom", null), "booking_com");
    assert.equal(classifyBookingSource("Airbnb", "reservation"), "airbnb");
    assert.equal(classifyBookingSource("Website", "direct"), "direct_website");
    assert.equal(classifyBookingSource("Smoobu Homepage", null), "direct_website");
    assert.equal(classifyBookingSource("Booking Engine", null), "direct_website");
    assert.equal(classifyBookingSource("Direct booking", "reservation"), "manual");
    assert.equal(classifyBookingSource("Manual Entry", null), "manual");
    assert.equal(classifyBookingSource("Expedia", "reservation"), "other_channel");
    assert.equal(classifyBookingSource("Blocked channel auto", "reservation"), "unknown");
    assert.equal(classifyBookingSource(null, null), "unknown");
    assert.equal(classifyBookingSource("Unknown", null), "unknown");
  });

  it("normalizes a Booking.com payload without fabricating missing values or coercing null price to 0", () => {
    const normalized = normalizeSmoobuReservation({
      id: 98765,
      "reference-id": "BK-4421",
      type: "reservation",
      arrival: "2027-01-10",
      departure: "2027-01-14",
      "created-at": "2026-12-19 10:00:00",
      "modified-at": "2026-12-20 08:30:00",
      apartment: { id: 1234, name: "Studio Vanille" },
      channel: { id: 70, name: "Booking.com" },
      firstname: "Marie",
      lastname: "Laurent",
      email: "marie@example.com",
      adults: 2,
      children: 1,
      price: null,
      currency: "xpf",
      "price-paid": false,
      "is-blocked-booking": false,
      cancelled: false,
    });

    assert.ok(normalized);
    assert.equal(normalized.externalReservationId, "98765");
    assert.equal(normalized.externalReference, "BK-4421");
    assert.equal(normalized.externalAccommodationId, "1234");
    assert.equal(normalized.sourceClassification, "booking_com");
    assert.equal(normalized.status, "confirmed");
    assert.equal(normalized.guestName, "Marie Laurent");
    assert.equal(normalized.totalPrice, null);
    assert.equal(normalized.currency, "XPF");
    assert.equal(normalized.paymentStatus, "unpaid");
    assert.equal(normalized.guestPhone, null);
    assert.equal(normalized.isDeletedExternally, false);
  });

  it("handles blocked dates, cancellations, deletions, and rejects inverted date ranges", () => {
    const blocked = normalizeSmoobuReservation({
      id: 101,
      arrival: "2027-02-01",
      departure: "2027-02-03",
      "is-blocked-booking": true,
    });
    assert.equal(blocked?.status, "blocked");

    const cancelled = normalizeSmoobuReservation({
      id: 102,
      type: "cancellation",
      arrival: "2027-02-01",
      departure: "2027-02-03",
      cancelled: true,
    });
    assert.equal(cancelled?.status, "cancelled");

    const deleted = normalizeSmoobuReservation(
      { id: 103, arrival: "2027-02-01", departure: "2027-02-03" },
      { eventAction: "deleteReservation" }
    );
    assert.equal(deleted?.status, "deleted");
    assert.equal(deleted?.isDeletedExternally, true);

    const invalidDates = normalizeSmoobuReservation({
      id: 104,
      arrival: "2027-02-05",
      departure: "2027-02-01",
    });
    assert.equal(invalidDates, null);
  });

  it("prevents stale updates and accidental resurrection of cancelled/deleted reservations", () => {
    // Rejects older modified timestamp
    const stale = shouldApplyExternalUpdate(
      { status: "confirmed", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "modified", externalUpdatedAt: "2026-12-20T09:00:00.000Z" }
    );
    assert.equal(stale.apply, false);
    assert.equal(stale.reason, "stale_external_timestamp");

    // Rejects resurrecting cancelled record without a strictly newer timestamp
    const resurrectNoTs = shouldApplyExternalUpdate(
      { status: "cancelled", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "confirmed", externalUpdatedAt: null }
    );
    assert.equal(resurrectNoTs.apply, false);

    const resurrectSameTs = shouldApplyExternalUpdate(
      { status: "deleted", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "confirmed", externalUpdatedAt: "2026-12-20T10:00:00.000Z" }
    );
    assert.equal(resurrectSameTs.apply, false);

    // Allows newer modification
    const newer = shouldApplyExternalUpdate(
      { status: "confirmed", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "modified", externalUpdatedAt: "2026-12-20T11:00:00.000Z" }
    );
    assert.equal(newer.apply, true);
  });

  it("builds deterministic webhook deduplication keys", () => {
    const k1 = buildWebhookEventKey({
      action: "updateReservation",
      externalResourceId: "555",
      externalUpdatedAt: "2026-12-20T10:00:00Z",
    });
    const k2 = buildWebhookEventKey({
      action: "UpdateReservation",
      externalResourceId: "555",
      externalUpdatedAt: "2026-12-20T10:00:00Z",
    });
    assert.equal(k1, k2);
    assert.equal(k1, "updatereservation:555:2026-12-20T10:00:00Z");
  });

  it("neutralizes spreadsheet formula injection in CSV exports", () => {
    assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
    assert.equal(escapeCsvCell("+SUM(A1:A2)"), "'+SUM(A1:A2)");
    assert.equal(escapeCsvCell("-100"), "'-100");
    assert.equal(escapeCsvCell("@evil"), "'@evil");
    assert.equal(escapeCsvCell('Guest, "VIP"'), '"Guest, ""VIP"""');
    assert.equal(escapeCsvCell(null), "");
  });

  it("computes today in Pacific/Tahiti (UTC-10)", () => {
    // 2026-12-20T05:00:00Z is 2026-12-19 19:00 in Tahiti
    assert.equal(
      getPropertyTodayIso("Pacific/Tahiti", new Date("2026-12-20T05:00:00Z")),
      "2026-12-19"
    );
  });

  it("computes multi-currency non-summing metrics, occupancy denominator, and excludes cancelled/blocked from stay counts", () => {
    const metrics = computeReservationMetrics(
      [
        // Currently staying (mapped)
        {
          status: "confirmed",
          arrivalDate: "2026-12-19",
          departureDate: "2026-12-22",
          totalPrice: 50000,
          currency: "XPF",
          sourceClassification: "booking_com",
          mappingStatus: "mapped",
        },
        // Arriving today (mapped, EUR)
        {
          status: "modified",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-23",
          totalPrice: 400,
          currency: "EUR",
          sourceClassification: "direct_website",
          mappingStatus: "mapped",
        },
        // Departing today (should NOT count as currently staying today)
        {
          status: "confirmed",
          arrivalDate: "2026-12-18",
          departureDate: "2026-12-20",
          totalPrice: 20000,
          currency: "XPF",
          sourceClassification: "manual",
          mappingStatus: "mapped",
        },
        // Blocked dates (excluded from arrivals/staying/gross booked)
        {
          status: "blocked",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-25",
          totalPrice: 99999,
          currency: "XPF",
          sourceClassification: "unknown",
          mappingStatus: "mapped",
        },
        // Cancelled (excluded from active metrics)
        {
          status: "cancelled",
          arrivalDate: "2026-12-20",
          departureDate: "2026-12-24",
          totalPrice: 80000,
          currency: "XPF",
          sourceClassification: "booking_com",
          mappingStatus: "unmapped",
        },
        // Upcoming unmapped
        {
          status: "confirmed",
          arrivalDate: "2026-12-25",
          departureDate: "2026-12-28",
          totalPrice: 100,
          currency: "EUR",
          sourceClassification: "airbnb",
          mappingStatus: "unmapped",
        },
      ],
      "2026-12-20",
      4
    );

    assert.equal(metrics.arrivalsToday, 1);
    assert.equal(metrics.departuresToday, 1);
    assert.equal(metrics.currentlyStaying, 2); // 19->22 and 20->23
    assert.equal(metrics.upcomingConfirmed, 1);
    assert.equal(metrics.cancelledCount, 1);
    assert.equal(metrics.unresolvedMappings, 1); // cancelled unmapped excluded
    assert.equal(metrics.occupancyPctToday, 50); // 2 mapped / 4 units
    assert.deepEqual(metrics.grossBookedByCurrency, { XPF: 70000, EUR: 500 });

    const zeroUnits = computeReservationMetrics([], "2026-12-20", 0);
    assert.equal(zeroUnits.occupancyPctToday, null);
  });

  it("validates inbound Smoobu webhook payloads with Zod", async () => {
    const { smoobuWebhookPayloadSchema } = await loadSchemasModule();
    const ok = smoobuWebhookPayloadSchema.safeParse({
      action: "newReservation",
      user: 42,
      data: { id: 9001, "modified-at": "2026-12-20 12:00:00" },
    });
    assert.equal(ok.success, true);

    const bad = smoobuWebhookPayloadSchema.safeParse({ action: "" });
    assert.equal(bad.success, false);
  });
});
