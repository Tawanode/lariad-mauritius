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

  it("does not disable translation globally on html or body", () => {
    const layout = read("app/layout.tsx");
    assert.doesNotMatch(layout, /translate="no"/);
    assert.doesNotMatch(layout, /notranslate/);
  });
});
