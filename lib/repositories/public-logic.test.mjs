import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveBookingCtaTarget,
  resolvePublicMediaUrl,
  sanitizeExternalBookingUrl,
} from "../media/resolve.ts";
import {
  buildRoomOptionsForProperty,
  buildWhatsAppEnquiry,
  resolvePropertyAndRoomSelection,
} from "../contact-enquiry.ts";

describe("Media Source Resolution & Security", () => {
  it("resolves valid local_static published WebP paths", () => {
    const url = resolvePublicMediaUrl({
      source_type: "local_static",
      visibility: "public_published",
      storage_bucket: null,
      storage_path: "/images/lescale-vanille-exterior.webp",
      public_url: "/images/lescale-vanille-exterior.webp",
    });
    assert.equal(url, "/images/lescale-vanille-exterior.webp");
  });

  it("blocks local_static path traversal, non-/images paths, and non-null buckets", () => {
    assert.equal(
      resolvePublicMediaUrl({
        source_type: "local_static",
        visibility: "public_published",
        storage_bucket: null,
        storage_path: "/images/../secret.webp",
      }),
      null
    );
    assert.equal(
      resolvePublicMediaUrl({
        source_type: "local_static",
        visibility: "public_published",
        storage_bucket: null,
        storage_path: "/private/photo.webp",
      }),
      null
    );
    assert.equal(
      resolvePublicMediaUrl({
        source_type: "local_static",
        visibility: "public_published",
        storage_bucket: "public-media",
        storage_path: "/images/ok.webp",
      }),
      null
    );
  });

  it("blocks private_draft and admin_export assets regardless of source_type", () => {
    assert.equal(
      resolvePublicMediaUrl({
        source_type: "supabase_storage",
        visibility: "private_draft",
        storage_bucket: "private-draft-media",
        storage_path: "properties/a/draft.webp",
      }),
      null
    );
    assert.equal(
      resolvePublicMediaUrl({
        source_type: "local_static",
        visibility: "private_draft",
        storage_bucket: null,
        storage_path: "/images/ok.webp",
      }),
      null
    );
  });

  it("resolves valid public-media supabase_storage URLs and rejects http/wrong buckets", () => {
    const ok = resolvePublicMediaUrl(
      {
        source_type: "supabase_storage",
        visibility: "public_published",
        storage_bucket: "public-media",
        storage_path: "properties/abc/hero.webp",
        public_url: null,
      },
      "https://kfuqmoqljviicexcfmvj.supabase.co"
    );
    assert.equal(
      ok,
      "https://kfuqmoqljviicexcfmvj.supabase.co/storage/v1/object/public/public-media/properties/abc/hero.webp"
    );

    assert.equal(
      resolvePublicMediaUrl({
        source_type: "supabase_storage",
        visibility: "public_published",
        storage_bucket: "private-draft-media",
        storage_path: "properties/abc/hero.webp",
      }),
      null
    );

    assert.equal(
      resolvePublicMediaUrl({
        source_type: "supabase_storage",
        visibility: "public_published",
        storage_bucket: "public-media",
        storage_path: "properties/abc/hero.webp",
        public_url: "http://insecure.example/hero.webp",
      }),
      null
    );
  });
});

describe("Smoobu-Ready Booking CTA Resolution", () => {
  it("routes enquiry_only mode to context-aware /contact URL", () => {
    const target = resolveBookingCtaTarget({
      bookingMode: "enquiry_only",
      propertySlug: "lescale-vanille",
      roomSlug: "studio-apartment",
    });
    assert.equal(target.isExternal, false);
    assert.equal(
      target.href,
      "/contact?property=lescale-vanille&room=studio-apartment#enquiry-form"
    );
  });

  it("uses HTTPS Smoobu link when configured, and falls back safely for invalid URLs", () => {
    assert.equal(sanitizeExternalBookingUrl("http://booking.smoobu.com/test"), null);
    assert.equal(
      sanitizeExternalBookingUrl("https://booking.smoobu.com/lescale"),
      "https://booking.smoobu.com/lescale"
    );

    const ext = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      smoobuBookingUrl: "https://booking.smoobu.com/lescale",
    });
    assert.equal(ext.isExternal, true);
    assert.equal(ext.href, "https://booking.smoobu.com/lescale");

    const fallback = resolveBookingCtaTarget({
      bookingMode: "smoobu_embed",
      propertySlug: "lescale-vanille",
      roomSlug: "one-bedroom-apartment",
      smoobuBookingUrl: null,
    });
    assert.equal(fallback.isExternal, false);
    assert.equal(
      fallback.href,
      "/contact?property=lescale-vanille&room=one-bedroom-apartment#enquiry-form"
    );
  });
});

describe("Multi-Property Context-Aware Enquiry Selection", () => {
  const properties = [
    {
      slug: "lescale-vanille",
      name: "L'Escale Vanille",
      phone: "+689 89 73 55 76",
      phoneDigits: "68989735576",
      rooms: buildRoomOptionsForProperty([
        { slug: "studio-apartment", name: "Self-Catering Studio Apartment", maxGuests: 2 },
        { slug: "one-bedroom-apartment", name: "One-Bedroom Holiday Apartment", maxGuests: 4 },
      ]),
    },
    {
      slug: "moorea-lagon",
      name: "Moorea Lagon Retreat",
      phone: "+689 87 00 00 00",
      phoneDigits: "68987000000",
      rooms: buildRoomOptionsForProperty([
        { slug: "lagoon-bungalow", name: "Lagoon Bungalow", maxGuests: 3 },
      ]),
    },
  ];

  it("preselects valid property and matching room", () => {
    const sel = resolvePropertyAndRoomSelection(
      properties,
      "moorea-lagon",
      "lagoon-bungalow"
    );
    assert.equal(sel.propertySlug, "moorea-lagon");
    assert.equal(sel.roomId, "lagoon-bungalow");
    assert.equal(sel.roomMismatchRejected, false);
  });

  it("rejects cross-property room mismatches safely", () => {
    const sel = resolvePropertyAndRoomSelection(
      properties,
      "lescale-vanille",
      "lagoon-bungalow"
    );
    assert.equal(sel.propertySlug, "lescale-vanille");
    assert.equal(sel.roomId, "help-me-choose");
    assert.equal(sel.roomMismatchRejected, true);
  });

  it("routes WhatsApp message to selected property name and number", () => {
    const built = buildWhatsAppEnquiry(
      {
        enquiryType: "accommodation",
        fullName: "Test Guest",
        email: "",
        phone: "",
        roomId: "lagoon-bungalow",
        checkIn: "",
        checkOut: "",
        adults: 2,
        children: 0,
        message: "",
      },
      "68987000000",
      properties[1].rooms,
      "Moorea Lagon Retreat"
    );
    assert.match(built.url, /^https:\/\/wa\.me\/68987000000\?text=/);
    assert.ok(built.message.includes("Moorea Lagon Retreat"));
    assert.ok(built.message.includes("Lagoon Bungalow"));
  });
});
