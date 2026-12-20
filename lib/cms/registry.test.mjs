import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CMS_SECTION_TYPES,
  SECTION_REGISTRY_META,
  baseContentSchema,
  cmsPageCreateSchema,
  createDefaultSectionContent,
  extractMediaIdsFromSections,
  isReservedPublicSlug,
  safeHrefSchema,
} from "./registry.ts";

describe("Phase 4 CMS Section Registry & Validation", () => {
  it("registers metadata and default content for all 21 section types", () => {
    assert.equal(CMS_SECTION_TYPES.length, 21);
    for (const type of CMS_SECTION_TYPES) {
      const meta = SECTION_REGISTRY_META[type];
      assert.ok(meta, `Missing metadata for ${type}`);
      assert.equal(meta.allowsRawHtml, false);
      const defaults = createDefaultSectionContent(type);
      assert.ok(defaults.variant);
      const parsed = baseContentSchema.safeParse(defaults.content);
      assert.equal(parsed.success, true, `Default content invalid for ${type}`);
    }
  });

  it("blocks reserved public routes and path collisions on custom page creation", () => {
    for (const slug of ["admin", "api", "rooms", "gallery", "properties", "sitemap.xml", "robots.txt", "home"]) {
      assert.equal(isReservedPublicSlug(slug), true, `Expected ${slug} to be reserved`);
      const res = cmsPageCreateSchema.safeParse({
        title: "Test Page",
        slug,
        pageType: "custom",
      });
      assert.equal(res.success, false, `Should reject reserved slug ${slug}`);
    }
    const valid = cmsPageCreateSchema.safeParse({
      title: "Arrival Guide",
      slug: "arrival-guide",
      pageType: "custom",
    });
    assert.equal(valid.success, true);
  });

  it("blocks unsafe URLs and raw HTML/script markup in CMS fields", () => {
    assert.equal(safeHrefSchema.safeParse("/rooms").success, true);
    assert.equal(safeHrefSchema.safeParse("https://example.com").success, true);
    assert.equal(safeHrefSchema.safeParse("javascript:alert(1)").success, false);
    assert.equal(safeHrefSchema.safeParse("data:text/html,<h1>x</h1>").success, false);
    assert.equal(safeHrefSchema.safeParse("//evil.com").success, false);
    assert.equal(safeHrefSchema.safeParse("/rooms/../admin").success, false);

    assert.equal(
      baseContentSchema.safeParse({ heading: "<script>alert(1)</script>" }).success,
      false
    );
    assert.equal(
      baseContentSchema.safeParse({ subheading: "Clean Tahiti text." }).success,
      true
    );
  });

  it("extracts nested media asset UUIDs from section content and repeatable items", () => {
    const ids = extractMediaIdsFromSections([
      {
        content: {
          mediaAssetId: "a0000000-0000-4000-8000-000000000101",
          items: [
            { id: "1", mediaAssetId: "a0000000-0000-4000-8000-000000000102" },
            { id: "2", mediaAssetId: "not-a-uuid" },
            { id: "3", mediaAssetId: "a0000000-0000-4000-8000-000000000101" },
          ],
        },
      },
    ]);
    assert.deepEqual(ids.sort(), [
      "a0000000-0000-4000-8000-000000000101",
      "a0000000-0000-4000-8000-000000000102",
    ]);
  });
});
