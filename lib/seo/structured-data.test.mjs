import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { getPublicSiteOrigin } from "../public-url.ts";
import { localizeHref, stripLocalePrefix } from "../i18n/config.ts";

function toCanonicalAbsoluteUrl(pathOrUrl, locale) {
  const origin = getPublicSiteOrigin(undefined, { allowLocalDev: false });
  const trimmed = pathOrUrl.trim();
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const stripped = stripLocalePrefix(withLeadingSlash);
  const cleanBase = stripped === "/" ? "/" : stripped.replace(/\/+$/, "");
  const effectiveLocale =
    locale ??
    (withLeadingSlash === "/fr" || withLeadingSlash.startsWith("/fr/")
      ? "fr"
      : "en");
  return `${origin}${localizeHref(cleanBase, effectiveLocale)}`;
}

describe("Structured Data Canonical URL & BreadcrumbList Audit", () => {
  it("normalizes EN and FR canonical URLs without duplicate /fr or trailing slash drift", () => {
    assert.equal(toCanonicalAbsoluteUrl("/", "en"), "https://lescalevanille.com/");
    assert.equal(
      toCanonicalAbsoluteUrl("/rooms/", "en"),
      "https://lescalevanille.com/rooms"
    );
    assert.equal(
      toCanonicalAbsoluteUrl("/", "fr"),
      "https://lescalevanille.com/fr"
    );
    assert.equal(
      toCanonicalAbsoluteUrl("/fr/rooms/", "fr"),
      "https://lescalevanille.com/fr/rooms"
    );
    assert.equal(
      toCanonicalAbsoluteUrl("/fr/fr/about", "fr"),
      "https://lescalevanille.com/fr/about"
    );
  });

  it("ensures no public page JSON-LD BreadcrumbList or entity url uses raw relative paths", () => {
    const pages = [
      "app/(public)/rooms/page.tsx",
      "app/(public)/properties/page.tsx",
      "app/(public)/properties/[propertySlug]/page.tsx",
      "app/(public)/properties/[propertySlug]/rooms/page.tsx",
      "app/(public)/properties/[propertySlug]/rooms/[roomSlug]/page.tsx",
      "app/(public)/about/page.tsx",
      "app/(public)/contact/page.tsx",
      "app/(public)/experiences/page.tsx",
      "app/(public)/gallery/page.tsx",
      "app/(public)/fr/rooms/page.tsx",
      "app/(public)/fr/properties/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/rooms/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/rooms/[roomSlug]/page.tsx",
      "app/(public)/fr/about/page.tsx",
      "app/(public)/fr/contact/page.tsx",
      "app/(public)/fr/experiences/page.tsx",
      "app/(public)/fr/gallery/page.tsx",
    ];
    for (const rel of pages) {
      const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      assert.match(
        src,
        /build(?:Standalone)?Breadcrumb(?:List)?JsonLd/,
        `${rel} must use shared breadcrumb helper`
      );
      assert.doesNotMatch(
        src,
        /\bitem:\s*["'`]\/[^"'`]*["'`]/,
        `${rel} must not contain relative BreadcrumbList item URLs`
      );
      assert.doesNotMatch(
        src,
        /\burl:\s*["'`]\/[^"'`]*["'`]/,
        `${rel} must not contain relative JSON-LD url fields`
      );
    }
  });
});
