import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildInternalBookingHref,
  buildSmoobuApartmentBookingUrl,
  resolveBookingCtaTarget,
  resolvePublicMediaUrl,
  sanitizeExternalBookingUrl,
} from "../media/resolve.ts";
import {
  buildSmoobuEmbedEndpointUrl,
  isSmoobuIframeWidgetEndpoint,
} from "../integrations/smoobu/config.ts";
import { dedupeRoomGalleryImages } from "../media/gallery.ts";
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
      roomSlug: "vanira-iti",
    });
    assert.equal(target.isExternal, false);
    assert.equal(
      target.href,
      "/contact?property=lescale-vanille&room=vanira-iti#enquiry-form"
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
      roomSlug: "vanira-nui",
      smoobuBookingUrl: null,
    });
    assert.equal(fallback.isExternal, false);
    assert.equal(
      fallback.href,
      "/contact?property=lescale-vanille&room=vanira-nui#enquiry-form"
    );
  });

  it("enforces approved Smoobu hosts and builds apartment-specific URLs dynamically", () => {
    assert.equal(sanitizeExternalBookingUrl("https://evil.example.com/book"), null);
    assert.equal(sanitizeExternalBookingUrl("https://user:pass@booking.smoobu.com/9A1948116"), null);
    assert.equal(
      sanitizeExternalBookingUrl("https://booking.smoobu.com/9A1948116"),
      "https://booking.smoobu.com/9A1948116"
    );
    assert.equal(
      buildSmoobuApartmentBookingUrl("https://booking.smoobu.com/9A1948116", "3589667"),
      "https://booking.smoobu.com/9A1948116?apartmentId=3589667"
    );
    assert.equal(
      buildSmoobuApartmentBookingUrl("https://evil.example.com/9A1948116", "3589667"),
      null
    );
    assert.equal(
      buildSmoobuApartmentBookingUrl("https://booking.smoobu.com/9A1948116", "invalid id!"),
      null
    );
  });

  it("routes mapped rooms to Smoobu and keeps unmapped future rooms on enquiry-only fallback", () => {
    // Auto-generated URL from verified mapping (no explicit override needed)
    const mapped = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      roomSlug: "vanira-iti",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      verifiedSmoobuApartmentId: "3589667",
    });
    assert.equal(mapped.isExternal, true);
    assert.equal(mapped.href, "https://booking.smoobu.com/9A1948116?apartmentId=3589667");
    assert.equal(mapped.label, "Check Availability");

    // Explicit verified override takes precedence
    const overridden = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      roomSlug: "vanira-nui",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      roomBookingUrlOverride: "https://booking.smoobu.com/9A1948116?apartmentId=3589666",
      verifiedSmoobuApartmentId: "9999999",
    });
    assert.equal(overridden.isExternal, true);
    assert.equal(overridden.href, "https://booking.smoobu.com/9A1948116?apartmentId=3589666");

    // Unmapped future room MUST stay enquiry-only even when property is in smoobu_link mode
    const unmapped = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      roomSlug: "future-bungalow",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      roomBookingUrlOverride: null,
      verifiedSmoobuApartmentId: null,
    });
    assert.equal(unmapped.isExternal, false);
    assert.equal(unmapped.href, "/contact?property=lescale-vanille&room=future-bungalow#enquiry-form");
    assert.equal(unmapped.label, "Enquire About This Apartment");
  });

  it("routes public booking CTAs internally to /booking and /booking?room=... when preferInternalBooking is enabled", () => {
    assert.equal(buildInternalBookingHref(), "/booking");
    assert.equal(
      buildInternalBookingHref({ propertySlug: "lescale-vanille", roomSlug: "vanira-iti", includePropertyParam: false }),
      "/booking?room=vanira-iti"
    );
    assert.equal(
      buildInternalBookingHref({ propertySlug: "moorea-lagon", roomSlug: "lagoon-bungalow", includePropertyParam: true }),
      "/booking?property=moorea-lagon&room=lagoon-bungalow"
    );

    const internalProp = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      preferInternalBooking: true,
      includePropertyParam: false,
    });
    assert.equal(internalProp.isExternal, false);
    assert.equal(internalProp.href, "/booking");

    const internalRoom = resolveBookingCtaTarget({
      bookingMode: "smoobu_link",
      propertySlug: "lescale-vanille",
      roomSlug: "vanira-nui",
      smoobuBookingUrl: "https://booking.smoobu.com/9A1948116",
      verifiedSmoobuApartmentId: "3589666",
      preferInternalBooking: true,
      includePropertyParam: false,
    });
    assert.equal(internalRoom.isExternal, false);
    assert.equal(internalRoom.href, "/booking?room=vanira-nui");

    assert.equal(
      buildSmoobuEmbedEndpointUrl("https://login.smoobu.com/en/booking-tool/iframe/1948116", "3589667"),
      "https://login.smoobu.com/en/booking-tool/iframe/1948116/3589667"
    );
    assert.equal(
      buildSmoobuEmbedEndpointUrl("https://login.smoobu.com/en/booking-tool/iframe/1948116", "3589666"),
      "https://login.smoobu.com/en/booking-tool/iframe/1948116/3589666"
    );
    assert.equal(
      buildSmoobuEmbedEndpointUrl("https://booking.smoobu.com/9A1948116", "3589667"),
      "https://booking.smoobu.com/9A1948116?apartmentId=3589667"
    );
    assert.equal(
      isSmoobuIframeWidgetEndpoint("https://login.smoobu.com/en/booking-tool/iframe/1948116/3589667"),
      true
    );
    assert.equal(
      isSmoobuIframeWidgetEndpoint("https://booking.smoobu.com/9A1948116"),
      false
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
        { slug: "vanira-iti", name: "Vanira Iti", maxGuests: 4 },
        { slug: "vanira-nui", name: "Vanira Nui", maxGuests: 4 },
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

describe("Room Gallery Deduplication & Ordering", () => {
  it("preserves hero-first ordering, removes duplicates by URL, and merges missing captions/alt text", () => {
    const out = dedupeRoomGalleryImages([
      { src: "https://example.com/1.webp", alt: "Vanira Iti bedroom", caption: null },
      { src: "https://example.com/1.webp ", alt: "Duplicate", caption: "Primary view" },
      null,
      { src: "   ", alt: "Empty URL", caption: "Ignored" },
      { src: "https://example.com/2.webp", alt: "Kitchenette", caption: "Equipped kitchen" },
      { src: "https://example.com/3.webp", alt: "Bathroom", caption: null },
    ]);

    assert.equal(out.length, 3);
    assert.equal(out[0].src, "https://example.com/1.webp");
    assert.equal(out[0].alt, "Vanira Iti bedroom");
    assert.equal(out[0].caption, "Primary view");
    assert.equal(out[1].src, "https://example.com/2.webp");
    assert.equal(out[1].caption, "Equipped kitchen");
    assert.equal(out[2].src, "https://example.com/3.webp");
    assert.equal(out[2].caption, null);
  });

  it("handles a single photograph cleanly without duplicating it", () => {
    const out = dedupeRoomGalleryImages([
      { src: "/images/single.webp", alt: "Single room photo" },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0].caption, null);
  });
});
