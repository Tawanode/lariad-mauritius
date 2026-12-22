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

  it("removes global LodgingBusiness+Apartment duplication from PublicLayout and provides EN/FR parity", () => {
    const layoutSrc = fs.readFileSync(
      path.join(process.cwd(), "app/(public)/layout.tsx"),
      "utf8"
    );
    assert.doesNotMatch(
      layoutSrc,
      /application\/ld\+json/,
      "PublicLayout must not emit duplicate global JSON-LD"
    );
    assert.doesNotMatch(
      layoutSrc,
      /"Apartment"/,
      "PublicLayout must not apply Apartment typing globally"
    );

    const parityPairs = [
      ["app/(public)/page.tsx", "app/(public)/fr/page.tsx", "buildWebSiteJsonLd"],
      ["app/(public)/properties/page.tsx", "app/(public)/fr/properties/page.tsx", "ItemList"],
      ["app/(public)/rooms/page.tsx", "app/(public)/fr/rooms/page.tsx", "buildApartmentJsonLd"],
      ["app/(public)/experiences/page.tsx", "app/(public)/fr/experiences/page.tsx", "TouristAttraction"],
      ["app/(public)/gallery/page.tsx", "app/(public)/fr/gallery/page.tsx", "ImageGallery"],
      ["app/(public)/about/page.tsx", "app/(public)/fr/about/page.tsx", "AboutPage"],
      ["app/(public)/contact/page.tsx", "app/(public)/fr/contact/page.tsx", "ContactPage"],
    ];
    for (const [enFile, frFile, token] of parityPairs) {
      const enSrc = fs.readFileSync(path.join(process.cwd(), enFile), "utf8");
      const frSrc = fs.readFileSync(path.join(process.cwd(), frFile), "utf8");
      assert.match(enSrc, new RegExp(token), `${enFile} missing ${token}`);
      assert.match(frSrc, new RegExp(token), `${frFile} missing ${token}`);
    }

    const llmsSrc = fs.readFileSync(
      path.join(process.cwd(), "app/llms.txt/route.ts"),
      "utf8"
    );
    assert.match(llmsSrc, /text\/plain;\s*charset=utf-8/);
  });
});
