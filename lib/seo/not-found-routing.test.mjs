import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

describe("Soft-404 Prevention & Branded Not-Found Routing", () => {
  it("does not have a public loading.tsx that forces HTTP 200 streaming before notFound()", () => {
    assert.equal(
      fs.existsSync(path.join(process.cwd(), "app/(public)/loading.tsx")),
      false,
      "app/(public)/loading.tsx must not exist or dynamic notFound() routes return HTTP 200 soft-404s"
    );
  });

  it("provides a branded bilingual app/not-found.tsx page", () => {
    const src = read("app/not-found.tsx");
    assert.match(src, /#F8F5EE/, "not-found.tsx must use brand ivory background");
    assert.match(src, /#263E32/, "not-found.tsx must use brand forest-green accent");
    assert.match(src, /Page Not Found/, "not-found.tsx must include EN label");
    assert.match(src, /Page Introuvable/, "not-found.tsx must include FR label");
    assert.match(src, /href="\/"/, "not-found.tsx must link back to EN home");
    assert.match(src, /href="\/rooms"/, "not-found.tsx must link to apartments");
    assert.match(src, /href="\/fr"/, "not-found.tsx must link back to FR home");
  });

  it("enforces non-indexable uncached headers on HTTP 404 HTML responses in worker.ts", () => {
    const src = read("worker.ts");
    assert.match(src, /out\.status === 404 && isHtml/);
    assert.match(src, /X-Robots-Tag", "noindex, nofollow"/);
    assert.match(src, /Cache-Control", "private, no-store"/);
  });

  it("ensures dynamic EN/FR routes call notFound() without hardcoded route allowlists", () => {
    const dynamicRoutes = [
      "app/(public)/[slug]/page.tsx",
      "app/(public)/fr/[slug]/page.tsx",
      "app/(public)/properties/[propertySlug]/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/page.tsx",
      "app/(public)/properties/[propertySlug]/rooms/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/rooms/page.tsx",
      "app/(public)/properties/[propertySlug]/rooms/[roomSlug]/page.tsx",
      "app/(public)/fr/properties/[propertySlug]/rooms/[roomSlug]/page.tsx",
    ];
    for (const rel of dynamicRoutes) {
      const src = read(rel);
      assert.match(src, /\bnotFound\(\)/, `${rel} must call notFound()`);
      assert.doesNotMatch(
        src,
        /vanira-iti.*vanira-nui/s,
        `${rel} must not hardcode apartment slugs as an allowlist`
      );
    }
  });

  it("preserves slug redirects before calling notFound() on EN dynamic routes", () => {
    for (const rel of [
      "app/(public)/[slug]/page.tsx",
      "app/(public)/properties/[propertySlug]/page.tsx",
      "app/(public)/properties/[propertySlug]/rooms/[roomSlug]/page.tsx",
    ]) {
      const src = read(rel);
      assert.match(src, /getPublishedSlugRedirect/, `${rel} must preserve slug redirects`);
    }
  });

  it("distinguishes Supabase query errors from genuine missing records", () => {
    const propsSrc = read("lib/repositories/public-properties.ts");
    assert.match(
      propsSrc,
      /Failed to load property/,
      "getPublishedPropertyBySlug must throw on DB errors instead of returning null"
    );

    const cmsSrc = read("lib/cms/public-data.ts");
    assert.match(
      cmsSrc,
      /Failed to load CMS page/,
      "getPublishedCustomPageBySlug must throw on DB errors instead of returning null"
    );
    assert.match(
      cmsSrc,
      /Failed to load CMS publication/,
      "getPublishedCustomPageBySlug must throw on publication query errors"
    );
  });
});
