import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FIXED_EUR_TO_XPF,
  formatAdminMoney,
  parseAdminCurrency,
} from "./currency.ts";
import {
  CANONICAL_PUBLIC_SITE_URL,
  buildPublicSiteUrl,
  getPublicSiteOrigin,
} from "../public-url.ts";

const SAMPLE_RATES = {
  base: "EUR",
  eurToUsd: 1.0704,
  eurToXpf: FIXED_EUR_TO_XPF,
  xpfToUsd: 1.0704 / FIXED_EUR_TO_XPF,
  asOfDate: "2026-12-18",
  fetchedAt: "2026-12-20T15:00:00.000Z",
  source: "ECB via Frankfurter (fixed EUR/XPF parity)",
};

describe("Admin Currency Utility (XPF / USD)", () => {
  it("defaults invalid or missing cookie values to XPF", () => {
    assert.equal(parseAdminCurrency(undefined), "XPF");
    assert.equal(parseAdminCurrency(null), "XPF");
    assert.equal(parseAdminCurrency(""), "XPF");
    assert.equal(parseAdminCurrency("EUR"), "XPF");
    assert.equal(parseAdminCurrency("xpf"), "XPF");
    assert.equal(parseAdminCurrency("usd"), "USD");
    assert.equal(parseAdminCurrency("USD"), "USD");
  });

  it("handles missing and NaN values gracefully", () => {
    assert.equal(formatAdminMoney(null, "XPF", "XPF", SAMPLE_RATES).display, "—");
    assert.equal(formatAdminMoney(undefined, "XPF", "USD", SAMPLE_RATES).display, "—");
    assert.equal(formatAdminMoney(Number.NaN, "XPF", "USD", SAMPLE_RATES).display, "—");
  });

  it("shows exact original XPF amounts when display currency is XPF", () => {
    const res = formatAdminMoney(25000, "XPF", "XPF", SAMPLE_RATES, "en");
    assert.equal(res.display, "25,000 XPF");
    assert.equal(res.isApproximate, false);
    assert.equal(res.originalDisplay, null);
    assert.equal(res.conversionUnavailable, false);
  });

  it("converts XPF to approximate USD with 2 decimals and preserves original", () => {
    const expectedUsd = (11933.174 * SAMPLE_RATES.xpfToUsd).toFixed(2);
    const res = formatAdminMoney(11933.174, "XPF", "USD", SAMPLE_RATES, "en");
    assert.equal(res.display, `≈ $${expectedUsd}`);
    assert.equal(res.isApproximate, true);
    assert.equal(res.conversionUnavailable, false);
    assert.ok(res.originalDisplay?.includes("XPF"));
    assert.ok(res.tooltip?.includes("2026-12-18"));
  });

  it("converts EUR to approximate USD via EUR rate", () => {
    const res = formatAdminMoney(100, "EUR", "USD", SAMPLE_RATES, "en");
    assert.equal(res.display, "≈ $107.04");
    assert.equal(res.isApproximate, true);
    assert.equal(res.originalDisplay, "100 EUR");
  });

  it("does not mark zero or already-USD values as approximate", () => {
    const zero = formatAdminMoney(0, "XPF", "USD", SAMPLE_RATES, "en");
    assert.equal(zero.display, "$0.00");
    assert.equal(zero.isApproximate, false);

    const alreadyUsd = formatAdminMoney(199.5, "USD", "USD", SAMPLE_RATES, "en");
    assert.equal(alreadyUsd.display, "$199.50");
    assert.equal(alreadyUsd.isApproximate, false);
    assert.equal(alreadyUsd.originalDisplay, null);
  });

  it("falls back to original currency when exchange rates are missing or currency is unsupported", () => {
    const missing = formatAdminMoney(15000, "XPF", "USD", null, "en");
    assert.equal(missing.display, "15,000 XPF");
    assert.equal(missing.isApproximate, false);
    assert.equal(missing.conversionUnavailable, true);

    const unsupported = formatAdminMoney(320, "AUD", "USD", SAMPLE_RATES, "en");
    assert.equal(unsupported.display, "320 AUD");
    assert.equal(unsupported.isApproximate, false);
    assert.equal(unsupported.conversionUnavailable, true);
  });

  it("supports French tooltips and formatting", () => {
    const res = formatAdminMoney(10000, "XPF", "USD", SAMPLE_RATES, "fr");
    assert.equal(res.isApproximate, true);
    assert.ok(res.tooltip?.includes("Conversion approximative"));
  });
});

describe("Canonical Public Site URL Resolution", () => {
  it("defaults to https://lescalevanille.com", () => {
    assert.equal(getPublicSiteOrigin(undefined), CANONICAL_PUBLIC_SITE_URL);
    assert.equal(getPublicSiteOrigin(""), CANONICAL_PUBLIC_SITE_URL);
    assert.equal(buildPublicSiteUrl("/", undefined), "https://lescalevanille.com");
  });

  it("rejects admin subdomains and invalid URLs", () => {
    assert.equal(
      getPublicSiteOrigin("https://admin.lescalevanille.com"),
      CANONICAL_PUBLIC_SITE_URL
    );
    assert.equal(getPublicSiteOrigin("not-a-url"), CANONICAL_PUBLIC_SITE_URL);
    assert.equal(
      buildPublicSiteUrl("/rooms", "https://admin.lescalevanille.com"),
      "https://lescalevanille.com/rooms"
    );
  });

  it("builds canonical absolute URLs for paths and preserves valid public origin", () => {
    assert.equal(
      buildPublicSiteUrl("/properties/lescale-vanille", "https://lescalevanille.com/"),
      "https://lescalevanille.com/properties/lescale-vanille"
    );
    assert.equal(
      buildPublicSiteUrl("experiences", "https://lescalevanille.com"),
      "https://lescalevanille.com/experiences"
    );
  });
});
