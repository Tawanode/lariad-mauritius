import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  DB_COLLECTION_META,
  buildDefaultContactInfoItems,
  buildDefaultPolicyItems,
  getAvailableCollectionOptions,
  getExplicitSectionItems,
  resolveCollectionRecords,
  resolveLocalizedItemText,
  resolveSectionRepeatableItems,
} from "./section-items.ts";
import { buildDraftPreviewData } from "./preview-state.ts";
import { baseContentSchema } from "./registry.ts";
import { translateText } from "../i18n/translations.ts";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

const SIX_POLICIES = [
  {
    id: "pol-checkin",
    policyType: "check_in_out",
    title: "Check-in & Check-out",
    description:
      "Flexible arrival and departure arrangements are coordinated according to flight schedules and apartment readiness. Please share your flight details in advance.",
    iconKey: "clock",
    sortOrder: 0,
  },
  {
    id: "pol-smoking",
    policyType: "smoking",
    title: "Smoking Policy",
    description:
      "All apartments are strictly non-smoking indoors. Guests may smoke outdoors in open garden areas away from doorways and windows.",
    iconKey: "cigarette-off",
    sortOrder: 1,
  },
  {
    id: "pol-pets",
    policyType: "pets",
    title: "Pet Policy",
    description:
      "Pets are allowed upon prior request and approval. Additional charges may apply, so please mention your pet before confirming a reservation.",
    iconKey: "paw-print",
    sortOrder: 2,
  },
  {
    id: "pol-house-rules",
    policyType: "house_rules",
    title: "House Rules",
    description:
      "L'Escale Vanille is a quiet residential setting suited to travellers resting between flights. We kindly ask guests to respect quiet evening hours and keep shared areas tidy.",
    iconKey: "shield-check",
    sortOrder: 3,
  },
  {
    id: "pol-parking",
    policyType: "parking",
    title: "Parking & Arrival Arrangements",
    description:
      "Free private on-site parking is available for guests. Because we are located 500 m from Tahiti-Faa'a International Airport, walking or short taxi transfers are straightforward.",
    iconKey: "car",
    sortOrder: 4,
  },
  {
    id: "pol-languages",
    policyType: "languages",
    title: "Reservations & Languages",
    description:
      "Our team communicates in English and French. Direct bookings and enquiries are handled personally by our local hosts.",
    iconKey: "languages",
    sortOrder: 5,
  },
];

const MOCK_PRIMARY_PROPERTY = {
  id: "prop-lescale",
  slug: "lescale-vanille",
  name: "L'Escale Vanille",
  tagline: "Peaceful stay near Tahiti Airport",
  shortDescription: "Self-catering apartments 500 m from Tahiti-Faa'a Airport.",
  fullDescription: "Two private self-catering apartments in Fa'a'ā, Tahiti.",
  addressLine: "2 Aroa Aline",
  postalCode: "98702",
  city: "Fa'a'ā",
  region: "Tahiti",
  country: "French Polynesia",
  latitude: -17.5567,
  longitude: -149.6067,
  googleMapsUrl: "https://maps.google.com/?q=2+Aroa+Aline",
  phone: "+689 89 73 55 76",
  phoneDigits: "68989735576",
  email: null,
  bookingMode: "external_smoobu",
  smoobuBookingUrl: null,
  smoobuEmbedUrl: null,
  bookingCtaLabel: "Check Availability",
  enquiryFallbackEnabled: true,
  isPrimary: true,
  heroImage: null,
  rooms: [
    {
      id: "room-iti",
      slug: "vanira-iti",
      name: "Vanira Iti",
      shortDescription: "Cozy ground-floor apartment",
      fullDescription: "Cozy ground-floor apartment for up to 3 guests.",
      maxGuests: 3,
      bedConfiguration: "1 Queen + 1 Single",
      bookingUrlOverride: null,
      verifiedSmoobuApartmentId: 3589667,
      heroImage: null,
      amenities: [],
    },
    {
      id: "room-nui",
      slug: "vanira-nui",
      name: "Vanira Nui",
      shortDescription: "Spacious family apartment",
      fullDescription: "Spacious family apartment for up to 5 guests.",
      maxGuests: 5,
      bedConfiguration: "2 Queens + 1 Single",
      bookingUrlOverride: null,
      verifiedSmoobuApartmentId: 3589666,
      heroImage: null,
      amenities: [],
    },
  ],
  amenities: [
    { id: "am-wifi", name: "Free Wi-Fi", category: "connectivity", scope: "property", iconKey: null },
    { id: "am-ac", name: "Air Conditioning", category: "comfort", scope: "property", iconKey: null },
    { id: "am-parking", name: "Free Private Parking", category: "parking", scope: "property", iconKey: null },
  ],
  policies: SIX_POLICIES,
};

describe("CMS Universal Repeatable Items & DB-Backed Collections", () => {
  it("exposes all six existing property policy cards in the editor with exact wording and FR translations", () => {
    const legacySectionContent = {
      eyebrow: "Property Policies",
      heading: "Good to Know",
      tone: "ivory",
      spacing: "default",
    };

    const resolved = resolveSectionRepeatableItems(
      "policies_grid",
      legacySectionContent,
      MOCK_PRIMARY_PROPERTY,
      { includeHidden: true, fallbackTranslate: translateText }
    );

    assert.equal(resolved.isFallbackInitialized, true);
    assert.equal(resolved.items.length, 6);
    assert.deepEqual(
      resolved.items.map((it) => it.title),
      [
        "Check-in & Check-out",
        "Smoking Policy",
        "Pet Policy",
        "House Rules",
        "Parking & Arrival Arrangements",
        "Reservations & Languages",
      ]
    );
    assert.deepEqual(
      resolved.items.map((it) => it.icon),
      ["Clock", "CigaretteOff", "PawPrint", "ShieldCheck", "Car", "Languages"]
    );
    assert.equal(resolved.items[2].description, SIX_POLICIES[2].description);
    assert.ok(resolved.items[0].titleFr && resolved.items[0].titleFr.length > 0);
  });

  it("supports add, edit, duplicate, reorder, hide and delete without falling back", () => {
    const initial = buildDefaultPolicyItems(MOCK_PRIMARY_PROPERTY);

    // Edit title & FR override
    const edited = initial.map((it, i) =>
      i === 0 ? { ...it, title: "Arrival & Departure", titleFr: "Arrivée & Départ" } : it
    );
    // Duplicate item 1
    const duplicated = [
      ...edited.slice(0, 2),
      { ...edited[1], id: "pol-smoking-copy", title: "Smoking Policy (Terrace)" },
      ...edited.slice(2),
    ];
    // Reorder: move last item to first
    const reordered = [duplicated[duplicated.length - 1], ...duplicated.slice(0, -1)];
    // Hide item 2
    const withHidden = reordered.map((it, i) => (i === 2 ? { ...it, isVisible: false } : it));
    // Delete item 3
    const afterDelete = withHidden.filter((_, i) => i !== 3);

    const content = { heading: "Policies", items: afterDelete };

    const editorView = resolveSectionRepeatableItems(
      "policies_grid",
      content,
      MOCK_PRIMARY_PROPERTY,
      { includeHidden: true }
    );
    const publicView = resolveSectionRepeatableItems(
      "policies_grid",
      content,
      MOCK_PRIMARY_PROPERTY,
      { includeHidden: false }
    );

    assert.equal(editorView.isFallbackInitialized, false);
    assert.equal(editorView.items.length, afterDelete.length);
    assert.equal(publicView.items.length, afterDelete.length - 1);
    assert.equal(editorView.items[0].id, "pol-languages");

    // Validate through Zod schema
    const validated = baseContentSchema.safeParse(content);
    assert.equal(validated.success, true);
  });

  it("keeps intentionally empty repeatable items and curated collections empty (never silently restores fallbacks)", () => {
    assert.deepEqual(getExplicitSectionItems({ items: [] }), []);
    assert.equal(getExplicitSectionItems({}), null);

    const emptyPolicies = resolveSectionRepeatableItems(
      "policies_grid",
      { items: [] },
      MOCK_PRIMARY_PROPERTY
    );
    assert.equal(emptyPolicies.isFallbackInitialized, false);
    assert.deepEqual(emptyPolicies.items, []);

    const emptyContacts = resolveSectionRepeatableItems(
      "contact_info",
      { items: [] },
      MOCK_PRIMARY_PROPERTY
    );
    assert.equal(emptyContacts.isFallbackInitialized, false);
    assert.deepEqual(emptyContacts.items, []);

    const emptyCuratedRooms = resolveCollectionRecords(MOCK_PRIMARY_PROPERTY.rooms, {
      collectionConfig: { mode: "curated", itemIds: [], hiddenIds: [] },
    });
    assert.equal(emptyCuratedRooms.mode, "curated");
    assert.deepEqual(emptyCuratedRooms.items, []);
  });

  it("initializes contact_info default cards when legacy content.items is undefined", () => {
    const defaults = buildDefaultContactInfoItems(MOCK_PRIMARY_PROPERTY);
    assert.equal(defaults.length, 3);
    assert.deepEqual(
      defaults.map((d) => d.title),
      ["WhatsApp", "Telephone", "Address"]
    );
    assert.match(defaults[0].linkHref ?? "", /^https:\/\/wa\.me\/68989735576/);
    assert.equal(defaults[1].linkHref, "tel:+68989735576");
  });

  it("curates, reorders, hides and removes DB-backed collection references without mutating authoritative records", () => {
    const authoritativeAmenities = MOCK_PRIMARY_PROPERTY.amenities;

    // Auto mode returns all authoritative records in default order
    const autoRes = resolveCollectionRecords(authoritativeAmenities, {});
    assert.equal(autoRes.mode, "auto");
    assert.deepEqual(
      autoRes.items.map((a) => a.id),
      ["am-wifi", "am-ac", "am-parking"]
    );

    // Curated mode reorders and hides without modifying authoritativeAmenities
    const curatedRes = resolveCollectionRecords(authoritativeAmenities, {
      collectionConfig: {
        mode: "curated",
        itemIds: ["am-parking", "am-wifi", "am-ac"],
        hiddenIds: ["am-wifi"],
      },
    });
    assert.equal(curatedRes.mode, "curated");
    assert.deepEqual(
      curatedRes.items.map((a) => a.id),
      ["am-parking", "am-ac"]
    );
    // Authoritative records untouched
    assert.equal(authoritativeAmenities.length, 3);
    assert.equal(authoritativeAmenities[0].id, "am-wifi");

    // Editor view with includeHidden=true still shows hidden item so it can be unhidden
    const editorCurated = resolveCollectionRecords(
      authoritativeAmenities,
      {
        collectionConfig: {
          mode: "curated",
          itemIds: ["am-parking", "am-wifi"],
          hiddenIds: ["am-wifi"],
        },
      },
      { includeHidden: true }
    );
    assert.deepEqual(
      editorCurated.items.map((a) => a.id),
      ["am-parking", "am-wifi"]
    );

    // Verify all 9 DB-backed section types have module metadata & Manage links
    const expectedModules = [
      "property_grid",
      "room_showcase",
      "room_listing",
      "amenities_grid",
      "gallery_preview",
      "gallery_filterable",
      "experiences_grid",
      "reviews_grid",
      "faq_accordion",
    ];
    for (const secType of expectedModules) {
      assert.ok(DB_COLLECTION_META[secType]?.manageHref.startsWith("/admin/"));
    }
  });

  it("preserves bilingual EN/FR content and prefers explicit FR overrides over dictionary lookup", () => {
    // Explicit French override takes precedence even when English is newly edited
    assert.equal(
      resolveLocalizedItemText(
        "Custom Newly Edited Policy Title",
        "Titre de politique personnalisé",
        "fr"
      ),
      "Titre de politique personnalisé"
    );
    // English locale always returns English value
    assert.equal(
      resolveLocalizedItemText(
        "Custom Newly Edited Policy Title",
        "Titre de politique personnalisé",
        "en"
      ),
      "Custom Newly Edited Policy Title"
    );
    // Missing FR override falls back to translateText dictionary for existing EN copy
    const translated = resolveLocalizedItemText("Smoking Policy", "", "fr", translateText);
    assert.ok(translated && translated.length > 0);
  });

  it("synchronizes live unsaved repeatable item edits into preview data without mutating published base data", () => {
    const baseData = {
      pageId: "page-contact",
      slug: "contact",
      title: "Contact",
      pageType: "system",
      locale: "en",
      sections: [
        {
          id: "sec-policies",
          sectionType: "policies_grid",
          variant: "default",
          sortOrder: 0,
          isVisible: true,
          isDeletedDraft: false,
          content: {
            heading: "Property Policies",
            items: buildDefaultPolicyItems(MOCK_PRIMARY_PROPERTY),
          },
        },
      ],
      mediaMap: {},
      properties: [MOCK_PRIMARY_PROPERTY],
      primaryProperty: MOCK_PRIMARY_PROPERTY,
      experiences: [],
      gallery: { items: [], properties: [], source: "static_fallback" },
      faqs: [],
      reviews: [],
      seo: null,
    };

    const unsavedSections = [
      {
        ...baseData.sections[0],
        content: {
          ...baseData.sections[0].content,
          items: [
            {
              id: "pol-custom",
              icon: "Clock",
              title: "Unsaved Early Check-in",
              titleFr: "Arrivée anticipée (brouillon)",
              description: "Available upon request.",
              isVisible: true,
            },
          ],
        },
      },
    ];

    const preview = buildDraftPreviewData(baseData, {
      title: "Contact",
      sections: unsavedSections,
      mediaMap: {},
      locale: "fr",
    });

    const previewItems = resolveSectionRepeatableItems(
      "policies_grid",
      preview.sections[0].content,
      preview.primaryProperty
    ).items;
    const baseItems = resolveSectionRepeatableItems(
      "policies_grid",
      baseData.sections[0].content,
      baseData.primaryProperty
    ).items;

    assert.equal(previewItems.length, 1);
    assert.equal(
      resolveLocalizedItemText(previewItems[0].title, previewItems[0].titleFr, "fr"),
      "Arrivée anticipée (brouillon)"
    );
    // Published/base data remains isolated with original 6 policies
    assert.equal(baseItems.length, 6);

    // Verify getAvailableCollectionOptions returns authoritative options
    const roomOpts = getAvailableCollectionOptions("room_listing", {}, baseData);
    assert.equal(roomOpts.length, 2);
  });

  it("ensures preview and public renderers both consume the shared resolution helpers", () => {
    const previewRenderer = read("components/cms/CmsSectionRenderer.tsx");
    const publicRenderer = read("components/cms/CmsPublicPageRenderer.tsx");
    for (const src of [previewRenderer, publicRenderer]) {
      assert.match(src, /resolveSectionRepeatableItems/);
      assert.match(src, /resolveLocalizedItemText/);
      assert.match(src, /resolveCollectionRecords/);
    }

    const migration = read(
      "supabase/migrations/20261225000100_backfill_policies_grid_editable_items.sql"
    );
    assert.match(migration, /not\s*\(\s*coalesce\(draft_content,\s*'\{\}'::jsonb\)\s*\?\s*'items'\s*\)/i);
    assert.equal(/\b(delete\s+from|truncate)\b/i.test(migration), false);
  });
});
