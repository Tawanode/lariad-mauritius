import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bookableUnitSchema,
  canonicalPathSchema,
  detectImageMimeFromBytes,
  propertyDraftSchema,
  roomDraftSchema,
  safeHttpsMapsUrlSchema,
  sanitizeFilename,
  slugify,
} from "./validation.ts";
import {
  validatePropertyForPublish,
  validateRoomForPublish,
} from "./draft-helpers.ts";

describe("Phase 3A Admin Validation & Draft Helpers", () => {
  it("slugifies accented French Polynesian names cleanly", () => {
    assert.equal(slugify("L'Escale Vanille — Fa'a'ā!"), "l-escale-vanille-fa-a-a");
    assert.equal(slugify("  Villa Moorea Lagoon  "), "villa-moorea-lagoon");
  });

  it("sanitizes uploaded filenames safely", () => {
    assert.equal(sanitizeFilename("../../Evil File (1).JPG"), "evil-file-1.jpg");
    assert.equal(sanitizeFilename("photo.exe"), "photo.webp");
  });

  it("detects valid image magic bytes and rejects spoofed non-images", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const avif = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]);
    const html = new TextEncoder().encode("<script>alert(1)</script>");

    assert.equal(detectImageMimeFromBytes(jpeg), "image/jpeg");
    assert.equal(detectImageMimeFromBytes(png), "image/png");
    assert.equal(detectImageMimeFromBytes(webp), "image/webp");
    assert.equal(detectImageMimeFromBytes(avif), "image/avif");
    assert.equal(detectImageMimeFromBytes(html), null);
  });

  it("validates HTTPS Google Maps URLs and rejects unsafe schemes", () => {
    assert.equal(
      safeHttpsMapsUrlSchema.safeParse("https://maps.google.com/?q=Tahiti").success,
      true
    );
    assert.equal(
      safeHttpsMapsUrlSchema.safeParse("https://evil.example.com/map").success,
      false
    );
    assert.equal(
      safeHttpsMapsUrlSchema.safeParse("javascript:alert(1)").success,
      false
    );
  });

  it("validates canonical paths strictly", () => {
    assert.equal(canonicalPathSchema.safeParse("/properties/lescale-vanille").success, true);
    assert.equal(canonicalPathSchema.safeParse("//evil.com/x").success, false);
    assert.equal(canonicalPathSchema.safeParse("/properties/../admin").success, false);
  });

  it("enforces guest capacity consistency on room drafts", () => {
    const valid = roomDraftSchema.safeParse({
      propertyId: "a0000000-0000-4000-8000-000000000001",
      name: "Studio",
      slug: "studio",
      maxGuests: 2,
      maxAdults: 2,
      maxChildren: 1,
    });
    assert.equal(valid.success, true);

    const bad = roomDraftSchema.safeParse({
      propertyId: "a0000000-0000-4000-8000-000000000001",
      name: "Studio",
      slug: "studio",
      maxGuests: 2,
      maxAdults: 4,
    });
    assert.equal(bad.success, false);
  });

  it("validates coordinate bounds and bookable unit codes", () => {
    const badCoord = propertyDraftSchema.safeParse({
      name: "Villa Test",
      slug: "villa-test",
      latitude: 120,
    });
    assert.equal(badCoord.success, false);

    const goodUnit = bookableUnitSchema.safeParse({
      propertyId: "a0000000-0000-4000-8000-000000000001",
      roomCategoryId: "a0000000-0000-4000-8000-000000000002",
      unitCode: "STUDIO-01",
      unitName: "Garden Studio 1",
    });
    assert.equal(goodUnit.success, true);

    const badUnit = bookableUnitSchema.safeParse({
      propertyId: "a0000000-0000-4000-8000-000000000001",
      roomCategoryId: "a0000000-0000-4000-8000-000000000002",
      unitCode: "bad code!!",
      unitName: "Unit",
    });
    assert.equal(badUnit.success, false);
  });

  it("builds accurate publish readiness checklists", () => {
    const parsedProp = propertyDraftSchema.parse({
      name: "Villa Test",
      slug: "villa-test",
    });
    const propChecks = validatePropertyForPublish(parsedProp);
    assert.equal(propChecks.find((c) => c.key === "name")?.passed, true);
    assert.equal(propChecks.find((c) => c.key === "slug")?.passed, true);
    assert.equal(propChecks.find((c) => c.key === "hero")?.passed, false);

    const parsedRoom = roomDraftSchema.parse({
      propertyId: "a0000000-0000-4000-8000-000000000001",
      name: "Lagoon Room",
      slug: "lagoon-room",
      maxGuests: 2,
    });
    const roomChecks = validateRoomForPublish(parsedRoom);
    assert.equal(roomChecks.find((c) => c.key === "capacity")?.passed, true);
    assert.equal(roomChecks.find((c) => c.key === "amenities")?.passed, false);
  });
});
