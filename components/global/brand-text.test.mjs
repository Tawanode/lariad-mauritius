import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

describe("Brand Name & Language Toggle Translation Protection", () => {
  it("defines reusable BrandName and protectBrandNames helper with both translate='no' and notranslate", () => {
    const src = read("components/global/BrandText.tsx");
    assert.match(src, /L'Escale Vanille/);
    assert.match(src, /Vanira Iti/);
    assert.match(src, /Vanira Nui/);
    assert.match(src, /translate="no"/);
    assert.match(src, /className="notranslate"/);
    // Pattern handles both straight and curly apostrophes
    assert.match(src, /L\['’\]Escale Vanille/);
  });

  it("protects Navbar logo, LanguageSwitcher EN/FR buttons, Footer, Booking, 404 and CMS renderer", () => {
    const navbar = read("components/layout/Navbar.tsx");
    assert.match(navbar, /translate="no"/);
    assert.match(navbar, /notranslate font-display/);

    const switcher = read("components/global/LanguageSwitcher.tsx");
    assert.match(switcher, /translate="no"/);
    assert.match(switcher, /notranslate inline-flex/);
    assert.match(switcher, /notranslate px-2/);

    const footer = read("components/layout/Footer.tsx");
    assert.match(footer, /translate="no"/);
    assert.match(footer, /protectBrandNames/);

    const booking = read("components/booking/BookingEngineClient.tsx");
    assert.match(booking, /translate="no"/);
    assert.match(booking, /protectBrandNames/);

    const notFound = read("app/not-found.tsx");
    assert.match(notFound, /translate="no"/);
    assert.match(notFound, /className="notranslate"/);

    const cms = read("components/cms/CmsPublicPageRenderer.tsx");
    assert.match(cms, /protectBrandNames\(/);

    const dir = read("components/properties/PropertiesDirectory.tsx");
    assert.match(dir, /BrandName/);
    assert.match(dir, /protectBrandNames/);

    const detail = read("components/properties/PropertyDetailView.tsx");
    assert.match(detail, /BrandName/);
    assert.match(detail, /protectBrandNames/);
  });

  it("protects Booking.com in BrandText", () => {
    const src = read("components/global/BrandText.tsx");
    assert.match(src, /"Booking\.com"/);
    assert.match(src, /Booking\\\.com/);
  });

  it("uses HibiscusLogo across all shared brand components with zero Palmtree or VanillaOrchidLogo references", () => {
    const brandedFiles = [
      "components/layout/Navbar.tsx",
      "components/layout/Footer.tsx",
      "app/not-found.tsx",
      "components/admin/AdminShell.tsx",
      "app/(admin)/admin/login/page.tsx",
      "app/(admin)/admin/forgot-password/page.tsx",
      "app/(admin)/admin/reset-password/page.tsx",
    ];
    for (const file of brandedFiles) {
      const content = read(file);
      assert.match(content, /HibiscusLogo/, `${file} should use HibiscusLogo`);
      assert.doesNotMatch(content, /Palmtree/, `${file} should not reference Palmtree`);
      assert.doesNotMatch(content, /VanillaOrchidLogo/, `${file} should not reference VanillaOrchidLogo`);
    }
  });

  it("renders BookingReviewBanner with EN/FR copy, protected Booking.com name, verified URL, and no aggregateRating schema", () => {
    const src = read("components/home/BookingReviewBanner.tsx");
    assert.match(src, /Very good/);
    assert.match(src, /Très bien/);
    assert.match(src, /Based on/);
    assert.match(src, /avis clients sur/);
    assert.match(src, /<BrandName/);
    assert.match(src, /https:\/\/www\.booking\.com\/hotel\/pf\/appartement-f2\.en-gb\.html/);
    assert.doesNotMatch(src, /aggregateRating/i);
  });

  it("does not disable translation globally on html or body", () => {
    const layout = read("app/layout.tsx");
    assert.doesNotMatch(layout, /translate="no"/);
    assert.doesNotMatch(layout, /notranslate/);
  });
});
