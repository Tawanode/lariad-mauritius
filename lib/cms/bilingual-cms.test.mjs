import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  formatLocalizedCurrency,
  formatLocalizedDate,
  formatLocalizedNumber,
  normalizeFrenchHospitalityTypography,
  protectForTranslation,
  restoreProtectedTerms,
} from "../i18n/brand-glossary.ts";
import { translateCmsSectionContent } from "../admin/section-translator.ts";
import {
  resolveLocalizedBody,
  resolveLocalizedItemText,
  resolvePolicySource,
  resolveSectionRepeatableItems,
} from "./section-items.ts";
import { baseContentSchema } from "./registry.ts";
import { buildDraftPreviewData } from "./preview-state.ts";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

describe("Bilingual CMS Storage, Brand Protection, Local Translator & Policy Ownership", () => {
  it("protects brand names, URLs, phones, emails and ratings during translation and restores them verbatim", () => {
    const input =
      "Book Vanira Iti or Vanira Nui at L'Escale Vanille (8.2/10 on Booking.com) via https://lescalevanille.com or +689 89 73 55 76!";
    const { masked, tokens } = protectForTranslation(input);

    assert.equal(masked.includes("L'Escale Vanille"), false);
    assert.equal(masked.includes("Vanira Iti"), false);
    assert.equal(masked.includes("Vanira Nui"), false);
    assert.equal(masked.includes("Booking.com"), false);
    assert.equal(masked.includes("https://lescalevanille.com"), false);
    assert.equal(masked.includes("+689 89 73 55 76"), false);

    // Simulate a machine translation that mutates surrounding text
    const simulatedFr = masked.replace(/^Book/, "Réservez").replace(" or ", " ou ");
    const restored = restoreProtectedTerms(simulatedFr, tokens);
    const polished = normalizeFrenchHospitalityTypography(restored);

    assert.match(polished, /L'Escale Vanille/);
    assert.match(polished, /Vanira Iti/);
    assert.match(polished, /Vanira Nui/);
    assert.match(polished, /Booking\.com/);
    assert.match(polished, /https:\/\/lescalevanille\.com/);
    assert.match(polished, /\+689 89 73 55 76/);
    assert.match(polished, /\u00A0!/);
  });

  it("formats French typography without corrupting URLs or 24-hour times", () => {
    const text = "Check-in: 14:00! Visit https://lescalevanille.com?lang=fr";
    const formatted = normalizeFrenchHospitalityTypography(text);
    assert.match(formatted, /14:00\u00A0!/);
    assert.match(formatted, /https:\/\/lescalevanille\.com\?lang=fr/);
    assert.match(formatted, /Check-in\u00A0:/);
  });

  it("formats numbers, currencies, and dates cleanly in EN and FR", () => {
    assert.equal(formatLocalizedNumber(8.2, "en"), "8.2");
    assert.equal(formatLocalizedNumber(8.2, "fr"), "8,2");
    assert.match(formatLocalizedCurrency(18000, "XPF", "fr"), /18/);
    assert.match(formatLocalizedDate("2026-07-14T12:00:00Z", "fr"), /juillet/i);
    assert.match(formatLocalizedDate("2026-07-14T12:00:00Z", "en"), /July/i);
  });

  it("validates independent EN/FR top-level section fields, CTAs, bodyFr, and translationLocked", () => {
    const content = {
      eyebrow: "Welcome",
      eyebrowFr: "Bienvenue",
      heading: "Your Peaceful Stay",
      headingFr: "Votre séjour paisible",
      subheading: "500 m from airport",
      subheadingFr: "À 500 m de l'aéroport",
      body: ["First paragraph."],
      bodyFr: ["Premier paragraphe."],
      primaryCta: {
        label: "Book Now",
        labelFr: "Réserver maintenant",
        href: "/booking",
        variant: "primary",
      },
      policySource: "property",
      translationLocked: true,
    };

    const parsed = baseContentSchema.safeParse(content);
    assert.equal(parsed.success, true);

    assert.deepEqual(
      resolveLocalizedBody(content.body, content.bodyFr, "fr"),
      ["Premier paragraphe."]
    );
    assert.deepEqual(
      resolveLocalizedBody(content.body, content.bodyFr, "en"),
      ["First paragraph."]
    );
    assert.equal(
      resolveLocalizedItemText(content.heading, content.headingFr, "fr"),
      "Votre séjour paisible"
    );
  });

  it("translates unlocked section fields EN→FR and FR→EN while respecting section & item translation locks", async () => {
    const fakeTranslate = async (text, src, dst) => ({
      ok: true,
      text: `[${src}->${dst}] ${text}`,
    });

    const section = {
      id: "sec-1",
      sectionType: "highlights_grid",
      variant: "icon_cards",
      sortOrder: 0,
      isVisible: true,
      content: {
        heading: "Why Stay Here",
        headingFr: "",
        subheading: "Quiet island retreat",
        primaryCta: { label: "Explore", href: "/rooms", variant: "primary" },
        items: [
          {
            id: "i-1",
            title: "Airport Access",
            description: "500 m away",
            translationLocked: false,
          },
          {
            id: "i-2",
            title: "Manual Policy",
            titleFr: "Règle vérifiée manuellement",
            description: "Custom",
            descriptionFr: "Texte manuel protégé",
            translationLocked: true,
          },
        ],
      },
    };

    // EN -> FR translates unlocked fields & items, skips locked item
    const resEnToFr = await translateCmsSectionContent({
      section,
      sourceLocale: "en",
      targetLocale: "fr",
      translate: fakeTranslate,
      force: false,
    });
    assert.equal(resEnToFr.skippedLocked, false);
    assert.equal(resEnToFr.section.content.headingFr, "[en->fr] Why Stay Here");
    assert.equal(
      resEnToFr.section.content.primaryCta.labelFr,
      "[en->fr] Explore"
    );
    assert.equal(
      resEnToFr.section.content.items[0].titleFr,
      "[en->fr] Airport Access"
    );
    // Locked item preserved verbatim
    assert.equal(
      resEnToFr.section.content.items[1].titleFr,
      "Règle vérifiée manuellement"
    );

    // Section-level lock skips auto-translation unless force=true
    const lockedSection = {
      ...resEnToFr.section,
      content: { ...resEnToFr.section.content, translationLocked: true },
    };
    const skipped = await translateCmsSectionContent({
      section: lockedSection,
      sourceLocale: "en",
      targetLocale: "fr",
      translate: fakeTranslate,
      force: false,
    });
    assert.equal(skipped.skippedLocked, true);
    assert.equal(skipped.translatedCount, 0);

    // FR -> EN works cleanly when unlocked
    const frSource = {
      id: "sec-2",
      sectionType: "hero_minimal",
      sortOrder: 0,
      isVisible: true,
      content: {
        heading: "",
        headingFr: "Bienvenue à L'Escale Vanille",
      },
    };
    const resFrToEn = await translateCmsSectionContent({
      section: frSource,
      sourceLocale: "fr",
      targetLocale: "en",
      translate: fakeTranslate,
      force: true,
    });
    assert.equal(
      resFrToEn.section.content.heading,
      "[fr->en] Bienvenue à L'Escale Vanille"
    );
  });

  it("enforces explicit policySource ownership between property_policies and page-level overrides", () => {
    const mockProperty = {
      id: "prop-1",
      policies: [
        {
          id: "pol-1",
          policyType: "pets",
          title: "Pet Policy",
          description: "Authoritative property wording.",
          iconKey: "paw-print",
          sortOrder: 0,
        },
      ],
    };

    // Uninitialized defaults to "property" (authoritative)
    assert.equal(resolvePolicySource({}), "property");
    assert.equal(resolvePolicySource({ policySource: "property" }), "property");
    const synced = resolveSectionRepeatableItems(
      "policies_grid",
      { policySource: "property" },
      mockProperty
    );
    assert.equal(synced.items.length, 1);
    assert.equal(synced.items[0].title, "Pet Policy");

    // Explicit page-level override with intentional empty array stays empty
    assert.equal(
      resolvePolicySource({ policySource: "override", items: [] }),
      "override"
    );
    const overriddenEmpty = resolveSectionRepeatableItems(
      "policies_grid",
      { policySource: "override", items: [] },
      mockProperty
    );
    assert.deepEqual(overriddenEmpty.items, []);
  });

  it("keeps local translator admin-only, Cloudflare AI fallback disabled by default, and preview/publish isolated", () => {
    // Public renderer never imports Chrome local translator
    const publicRenderer = read("components/cms/CmsPublicPageRenderer.tsx");
    assert.doesNotMatch(publicRenderer, /local-translator/);

    // Optional Cloudflare AI fallback is strictly authenticated & opt-in gated
    const translateRoute = read("app/api/admin/translate/route.ts");
    assert.match(translateRoute, /requireAdminSession/);
    assert.match(translateRoute, /ENABLE_CLOUDFLARE_AI_TRANSLATION/);
    assert.match(translateRoute, /@cf\/meta\/m2m100-1\.2b/);

    // wrangler.jsonc does NOT auto-enable billable AI binding
    const wrangler = read("wrangler.jsonc");
    assert.doesNotMatch(wrangler, /"ai"\s*:/);

    // Editor supports EN, FR, and EN + FR Compare mode + bilingual publish sync
    const editor = read("components/admin/pages/PageEditorClient.tsx");
    assert.match(editor, /TranslatorToolbar/);
    assert.match(editor, /previewLocaleMode/);
    assert.match(editor, /compareFrIframeRef/);
    assert.match(editor, /seoFr/);

    const actions = read("app/(admin)/admin/pages/actions.ts");
    assert.match(actions, /publish_cms_page_bilingual/);
    // Saving FR SEO draft only writes draft_* columns, never published_* columns
    assert.doesNotMatch(actions, /published_title\s*:/);

    // All 7 dedicated admin modules expose real EN/FR UI wired to translation actions
    for (const rel of [
      "components/admin/properties/PropertyEditorClient.tsx",
      "components/admin/rooms/RoomEditorClient.tsx",
      "components/admin/faqs/FaqsClient.tsx",
      "components/admin/amenities/AmenitiesClient.tsx",
      "components/admin/experiences/ExperienceEditorClient.tsx",
      "components/admin/navigation/NavigationManagerClient.tsx",
      "components/admin/settings/SettingsClient.tsx",
    ]) {
      assert.match(read(rel), /EntityFrenchTranslationsPanel/, `Missing EN/FR UI in ${rel}`);
    }

    // Public translations loader NEVER reads private content_translations drafts
    const publicTranslations = read("lib/repositories/public-translations.ts");
    assert.match(publicTranslations, /published_content_translations/);
    assert.doesNotMatch(publicTranslations, /\.from\(["']content_translations["']\)/);

    // Migration hydrates existing published FR content and defines atomic RPC
    const migration2 = read(
      "supabase/migrations/20261225000200_bilingual_cms_storage_and_translations.sql"
    );
    assert.match(migration2, /publish_cms_page_bilingual/);
    assert.match(migration2, /revoke\s+all\s+on\s+public\.content_translations\s+from\s+anon/i);
    assert.match(migration2, /revoke\s+all\s+on\s+function\s+public\.publish_cms_page_bilingual/i);

    // Preview build stays isolated from base data
    const base = {
      pageId: "p1",
      slug: "home",
      title: "Home",
      pageType: "home",
      locale: "en",
      sections: [
        {
          id: "s1",
          sectionType: "hero_full",
          sortOrder: 0,
          isVisible: true,
          content: { heading: "Published EN", headingFr: "Publié FR" },
        },
      ],
      mediaMap: {},
      properties: [],
      primaryProperty: null,
      experiences: [],
      gallery: { items: [], properties: [], source: "static_fallback" },
      faqs: [],
      reviews: [],
      seo: null,
    };
    const draftFrPreview = buildDraftPreviewData(base, {
      title: "Home",
      sections: [
        {
          ...base.sections[0],
          content: { heading: "Draft EN", headingFr: "Brouillon FR" },
        },
      ],
      mediaMap: {},
      locale: "fr",
    });
    assert.equal(draftFrPreview.sections[0].content.headingFr, "Brouillon FR");
    assert.equal(base.sections[0].content.headingFr, "Publié FR");
  });
});
