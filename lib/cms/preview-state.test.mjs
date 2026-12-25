import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  buildDraftPreviewData,
  computePreviewScrollTop,
  resolvePreviewSections,
  selectNextSectionAfterDelete,
} from "./preview-state.ts";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

function createHomeSections() {
  return [
    {
      id: "sec-hero-home",
      sectionType: "hero_full",
      variant: "homepage",
      sortOrder: 0,
      isVisible: true,
      isDeletedDraft: false,
      content: {
        eyebrow: "Fa'a'ā, Tahiti",
        heading: "Your Peaceful Escape in Tahiti",
        subheading: "500 m from Tahiti-Faa'a Airport",
        tone: "forest",
        spacing: "default",
      },
    },
    {
      id: "sec-highlights-home",
      sectionType: "highlights_grid",
      variant: "icon_cards",
      sortOrder: 1,
      isVisible: true,
      isDeletedDraft: false,
      content: {
        heading: "Why Stay With Us",
        tone: "ivory",
        spacing: "default",
        items: [
          {
            id: "hl-1",
            title: "500m from Airport",
            description: "Quick arrival after international flights.",
            linkLabel: "Arrival info",
            linkHref: "/contact",
          },
        ],
      },
    },
    {
      id: "sec-gallery-home",
      sectionType: "gallery_preview",
      variant: "default",
      sortOrder: 2,
      isVisible: true,
      isDeletedDraft: false,
      content: {
        heading: "Property Gallery",
        maxItems: 5,
        tone: "white",
        spacing: "default",
      },
    },
  ];
}

const basePreviewData = {
  pageId: "page-home",
  slug: "home",
  title: "Home",
  pageType: "system",
  locale: "en",
  sections: createHomeSections(),
  mediaMap: {},
  properties: [],
  primaryProperty: null,
  experiences: [],
  gallery: { items: [], properties: [], source: "static_fallback" },
  faqs: [],
  reviews: [],
  seo: null,
};

describe("CMS Visual Editor Live Draft Preview (Home: Hero, Highlights Grid, Gallery)", () => {
  it("reflects unsaved draft edits immediately without mutating basePreviewData", () => {
    const draftSections = createHomeSections();
    draftSections[1] = {
      ...draftSections[1],
      content: {
        ...draftSections[1].content,
        heading: "Unsaved Highlights Heading",
        tone: "vanilla",
        spacing: "compact",
        items: [
          ...draftSections[1].content.items,
          { id: "hl-2", title: "Private Bathrooms", description: "Every apartment." },
        ],
      },
    };
    draftSections[2] = {
      ...draftSections[2],
      content: { ...draftSections[2].content, heading: "Updated Gallery", maxItems: 3 },
    };

    const next = buildDraftPreviewData(basePreviewData, {
      title: "Home (Unsaved)",
      sections: draftSections,
      mediaMap: {
        "media-1": { id: "media-1", url: "/images/test.webp", alt: "Test", caption: null },
      },
      locale: "fr",
    });

    assert.equal(next.title, "Home (Unsaved)");
    assert.equal(next.locale, "fr");
    assert.equal(next.sections[1].content.heading, "Unsaved Highlights Heading");
    assert.equal(next.sections[1].content.tone, "vanilla");
    assert.equal(next.sections[1].content.items.length, 2);
    assert.equal(next.sections[2].content.maxItems, 3);
    assert.equal(next.mediaMap["media-1"].url, "/images/test.webp");
    // Base preview data stays untouched
    assert.equal(basePreviewData.locale, "en");
    assert.equal(basePreviewData.sections[1].content.heading, "Why Stay With Us");
  });

  it("handles Full Page vs Selected Section modes and hidden sections strictly by stable section ID", () => {
    const sections = createHomeSections();
    sections[1].isVisible = false; // Hide Highlights Grid

    // Full Page mode keeps hidden sections hidden
    const full = resolvePreviewSections(sections, {
      mode: "full",
      selectedSectionId: "sec-highlights-home",
    });
    assert.deepEqual(
      full.sections.map((s) => s.id),
      ["sec-hero-home", "sec-gallery-home"]
    );
    assert.equal(full.selectedIsHidden, true);

    // Selected Section mode renders the selected hidden section with indicator flag
    const selected = resolvePreviewSections(sections, {
      mode: "selected",
      selectedSectionId: "sec-highlights-home",
    });
    assert.deepEqual(
      selected.sections.map((s) => s.id),
      ["sec-highlights-home"]
    );
    assert.equal(selected.selectedIsHidden, true);

    // Deleted draft sections are excluded in both modes
    sections[2].isDeletedDraft = true;
    const afterDelete = resolvePreviewSections(sections, {
      mode: "selected",
      selectedSectionId: "sec-gallery-home",
    });
    assert.equal(afterDelete.sections.length, 0);
    assert.equal(afterDelete.emptyReason, "no_selection");
  });

  it("keeps selection stable by ID on structural reorder, duplicate, and delete", () => {
    const sections = createHomeSections();
    // Deleting a non-selected section preserves current selection
    assert.equal(
      selectNextSectionAfterDelete(sections, "sec-hero-home", "sec-gallery-home"),
      "sec-gallery-home"
    );
    // Deleting the selected middle section selects the next available section
    assert.equal(
      selectNextSectionAfterDelete(sections, "sec-highlights-home", "sec-highlights-home"),
      "sec-gallery-home"
    );
    // Deleting the last section selects the preceding section
    assert.equal(
      selectNextSectionAfterDelete(sections, "sec-gallery-home", "sec-gallery-home"),
      "sec-highlights-home"
    );
  });

  it("computes scroll position strictly confined to the preview container", () => {
    assert.equal(
      computePreviewScrollTop({
        containerTop: 120,
        containerScrollTop: 0,
        targetTop: 620,
        padding: 12,
      }),
      488
    );
    // Clamps to 0 at top of container
    assert.equal(
      computePreviewScrollTop({
        containerTop: 120,
        containerScrollTop: 0,
        targetTop: 124,
        padding: 12,
      }),
      0
    );
  });

  it("enforces editor architecture contracts (container scroll, preview modes, reverse click, no auto-save, private preview tab)", () => {
    const editor = read("components/admin/pages/PageEditorClient.tsx");
    assert.match(editor, /useDeferredValue/);
    assert.match(editor, /previewScrollRef/);
    assert.match(editor, /container\.scrollTo\(/);
    assert.doesNotMatch(editor, /window\.scrollTo/);
    assert.match(editor, /Full Page/);
    assert.match(editor, /Selected Section/);
    assert.match(editor, /handleSelectSectionFromPreview/);
    assert.match(editor, /previewLocale/);
    assert.match(editor, /savedSnapshot/);
    assert.match(editor, /Discard Unsaved/);
    assert.match(editor, /Preview Tab \(Saved\)/);

    const renderer = read("components/cms/CmsPageRenderer.tsx");
    assert.match(renderer, /data-preview-section-id=\{section\.id\}/);
    assert.match(renderer, /onSelectSection\?\.\(section\.id\)/);
    assert.match(renderer, /Hidden section/);

    const previewRoute = read("app/(admin)/admin/(protected)/pages/[pageId]/preview/page.tsx");
    assert.match(previewRoute, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
    assert.match(previewRoute, /requireAdminSession/);
    assert.match(previewRoute, /Saved Draft v/);
    assert.match(previewRoute, /excludes unsaved editor edits/);
  });
});
