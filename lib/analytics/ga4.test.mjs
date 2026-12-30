import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  convertXpfToEur,
  extractLocaleFromPath,
  getDefaultDeniedConsent,
  getGrantedAnalyticsConsent,
  isAnalyticsAllowedHost,
  isAnalyticsAllowedPath,
  parseEntityFromPath,
  resolveGaMeasurementId,
  sanitizeEventParams,
  sanitizePagePath,
  sanitizeReferrer,
} from "./ga4.ts";

describe("GA4 Analytics, Consent Mode v2 & Privacy Guards", () => {
  it("validates GA4 Measurement IDs strictly", () => {
    assert.equal(resolveGaMeasurementId("G-Z7BFL4TVM9"), "G-Z7BFL4TVM9");
    assert.equal(resolveGaMeasurementId("g-z7bfl4tvm9"), "G-Z7BFL4TVM9");
    assert.equal(resolveGaMeasurementId("UA-123456-1"), null);
    assert.equal(resolveGaMeasurementId(""), null);
  });

  it("enforces host isolation (public production domain only)", () => {
    assert.equal(isAnalyticsAllowedHost("lescalevanille.com"), true);
    assert.equal(isAnalyticsAllowedHost("www.lescalevanille.com"), true);
    assert.equal(isAnalyticsAllowedHost("admin.lescalevanille.com"), false);
    assert.equal(isAnalyticsAllowedHost("localhost"), false);
    assert.equal(isAnalyticsAllowedHost("lescale-vanille-tahiti.workers.dev"), false);
  });

  it("excludes admin, API, booking, preview, staging, and draft routes", () => {
    assert.equal(isAnalyticsAllowedPath("/"), true);
    assert.equal(isAnalyticsAllowedPath("/fr/rooms"), true);
    assert.equal(isAnalyticsAllowedPath("/admin"), false);
    assert.equal(isAnalyticsAllowedPath("/admin/login"), false);
    assert.equal(isAnalyticsAllowedPath("/api/health"), false);
    assert.equal(isAnalyticsAllowedPath("/booking"), false);
    assert.equal(isAnalyticsAllowedPath("/fr/booking"), false);
    assert.equal(isAnalyticsAllowedPath("/properties/lescale-vanille/preview"), false);
    assert.equal(isAnalyticsAllowedPath("/staging/test"), false);
  });

  it("keeps all consent signals denied by default and all ad signals denied after acceptance", () => {
    assert.deepEqual(getDefaultDeniedConsent(), {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    assert.deepEqual(getGrantedAnalyticsConsent(), {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  });

  it("strips query strings, hashes, and sensitive fields from URLs, referrers, and event payloads", () => {
    assert.equal(sanitizePagePath("/rooms?room=vanira-iti&token=secret#top"), "/rooms");
    assert.equal(sanitizePagePath("/fr/"), "/fr");
    assert.equal(
      sanitizeReferrer("https://www.google.com/search?q=tahiti+hotel"),
      "https://www.google.com/search"
    );
    assert.equal(
      sanitizeReferrer("https://admin.lescalevanille.com/reservations/123"),
      undefined
    );
    assert.equal(
      sanitizeReferrer("https://lescalevanille.com/booking?room=vanira-iti"),
      undefined
    );

    const safe = sanitizeEventParams({
      language: "fr",
      page_path: "/fr/rooms",
      property_slug: "lescale-vanille",
      room_slug: "vanira-iti",
      enquiry_type: "accommodation",
      email: "guest@example.com",
      phone: "+68989000000",
      fullName: "Secret Guest",
      reservation_id: "res_123",
      token: "tok_abc",
    });
    assert.deepEqual(safe, {
      language: "fr",
      page_path: "/fr/rooms",
      property_slug: "lescale-vanille",
      room_slug: "vanira-iti",
      enquiry_type: "accommodation",
    });
  });

  it("extracts locale and entity slugs for EN/FR view_property and view_room events", () => {
    assert.equal(extractLocaleFromPath("/"), "en");
    assert.equal(extractLocaleFromPath("/fr"), "fr");
    assert.deepEqual(parseEntityFromPath("/properties/lescale-vanille"), {
      propertySlug: "lescale-vanille",
      roomSlug: null,
    });
    assert.deepEqual(
      parseEntityFromPath("/fr/properties/lescale-vanille/rooms/vanira-iti"),
      {
        propertySlug: "lescale-vanille",
        roomSlug: "vanira-iti",
      }
    );
  });

  it("converts XPF to EUR using the fixed parity for future verified revenue", () => {
    assert.equal(convertXpfToEur(11933.174), 100);
    assert.equal(convertXpfToEur(0), 0);
  });

  it("loads gtag only after explicit acceptance, uses send_page_view: false, and supports withdrawal", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "components/analytics/GoogleAnalytics.tsx"),
      "utf8"
    );
    assert.match(src, /send_page_view:\s*false/);
    assert.match(src, /ga-disable-\$\{measurementId\}/);
    assert.match(src, /consent === "accepted"/);
    assert.match(src, /lastTrackedPathRef/);
    assert.match(src, /clearGaCookies/);
  });
});
