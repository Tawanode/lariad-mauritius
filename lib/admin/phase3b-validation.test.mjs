import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adminUserUpdateSchema,
  amenityInputSchema,
  containsUnsafeMarkup,
  faqInputSchema,
  isSafeLinkUrl,
  navigationItemInputSchema,
  reviewInputSchema,
  seoRecordInputSchema,
  siteSettingsInputSchema,
  slugRedirectInputSchema,
} from "./phase3b-validation.ts";

describe("Phase 3B Validation & Security Helpers", () => {
  it("allows safe navigation URLs and blocks unsafe protocols", () => {
    assert.equal(isSafeLinkUrl("/properties"), true);
    assert.equal(isSafeLinkUrl("/properties/lescale-vanille"), true);
    assert.equal(isSafeLinkUrl("https://maps.google.com/?q=Tahiti"), true);
    assert.equal(isSafeLinkUrl("mailto:test@example.com"), true);
    assert.equal(isSafeLinkUrl("tel:+68989735576"), true);
    assert.equal(isSafeLinkUrl("javascript:alert(1)"), false);
    assert.equal(isSafeLinkUrl("data:text/html,<script>"), false);
    assert.equal(isSafeLinkUrl("//evil.com/phish"), false);
    assert.equal(isSafeLinkUrl("/properties/../admin"), false);
  });

  it("blocks script and HTML event handler markup in plain-text CMS fields", () => {
    assert.equal(containsUnsafeMarkup("Clean Tahiti FAQ answer."), false);
    assert.equal(containsUnsafeMarkup("<script>alert(1)</script>"), true);
    assert.equal(containsUnsafeMarkup("<iframe src='https://evil.com'>"), true);
    assert.equal(
      faqInputSchema.safeParse({
        pageScope: "home",
        question: "Is Wi-Fi available?",
        answer: "<script>alert(1)</script>",
      }).success,
      false
    );
  });

  it("validates amenity, review, SEO, redirect, navigation, settings, and user schemas", () => {
    assert.equal(
      amenityInputSchema.safeParse({
        name: "Air Conditioning",
        slug: "air-conditioning",
        category: "Room Facilities",
        iconKey: "Wind",
        scope: "private",
      }).success,
      true
    );

    assert.equal(
      reviewInputSchema.safeParse({
        quote: "Quiet apartment close to the airport.",
        rating: 9.2,
        language: "en",
      }).success,
      true
    );
    assert.equal(
      reviewInputSchema.safeParse({
        quote: "Bad rating test",
        rating: 15,
      }).success,
      false
    );

    assert.equal(
      seoRecordInputSchema.safeParse({
        entityType: "property",
        entityId: "a0000000-0000-4000-8000-000000000001",
        draftTitle: "L'Escale Vanille Tahiti",
        canonicalPath: "/properties/lescale-vanille",
      }).success,
      true
    );

    assert.equal(
      slugRedirectInputSchema.safeParse({
        sourcePath: "/old-page",
        destinationPath: "/new-page",
        statusCode: 301,
      }).success,
      true
    );

    assert.equal(
      navigationItemInputSchema.safeParse({
        location: "header",
        label: "Properties",
        href: "/properties",
      }).success,
      true
    );
    assert.equal(
      navigationItemInputSchema.safeParse({
        location: "header",
        label: "Bad",
        href: "javascript:void(0)",
      }).success,
      false
    );

    assert.equal(
      siteSettingsInputSchema.safeParse({
        brandName: "L'Escale Vanille",
        siteName: "L'Escale Vanille Tahiti",
        defaultCurrency: "xpf",
      }).success,
      true
    );

    assert.equal(
      adminUserUpdateSchema.safeParse({
        role: "property_manager",
        isActive: true,
        canPublish: true,
        assignedPropertyIds: ["a0000000-0000-4000-8000-000000000001"],
      }).success,
      true
    );
  });
});
