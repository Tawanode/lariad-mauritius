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
import {
  CMS_PREVIEW_CHANNEL,
  isTrustedPreviewOrigin,
  parseFrameToParentMessage,
  parseParentToFrameMessage,
} from "./preview-bridge.ts";
import {
  PREVIEW_VIEWPORT_WIDTHS,
  computeCanvasScale,
  computeScaledFrameBox,
  computeScaledSectionScrollTop,
} from "./preview-canvas.ts";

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
      id: "sec-split-home",
      sectionType: "editorial_split",
      variant: "default",
      sortOrder: 1,
      isVisible: true,
      isDeletedDraft: false,
      content: {
        eyebrow: "Welcome",
        heading: "Your Peaceful Stay Near Tahiti Airport",
        body: ["Quiet self-catering apartments in Fa'a'ā."],
        imagePosition: "right",
        aspectRatio: "4:5",
        tone: "ivory",
        spacing: "default",
      },
    },
    {
      id: "sec-highlights-home",
      sectionType: "highlights_grid",
      variant: "icon_cards",
      sortOrder: 2,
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

describe("CMS Full-Screen Editor Workspace, Scaled Preview Canvas & Bridge Security", () => {
  it("reflects unsaved draft edits immediately without mutating basePreviewData", () => {
    const draftSections = createHomeSections();
    draftSections[0] = {
      ...draftSections[0],
      content: { ...draftSections[0].content, heading: "Updated Unsaved Hero Heading" },
    };
    draftSections[2] = {
      ...draftSections[2],
      content: {
        ...draftSections[2].content,
        heading: "Unsaved Highlights Heading",
        tone: "vanilla",
        spacing: "compact",
      },
    };

    const next = buildDraftPreviewData(basePreviewData, {
      title: "Home (Unsaved)",
      sections: draftSections,
      mediaMap: {},
      locale: "fr",
    });

    assert.equal(next.sections[0].content.heading, "Updated Unsaved Hero Heading");
    assert.equal(next.sections[2].content.heading, "Unsaved Highlights Heading");
    assert.equal(next.locale, "fr");
    assert.equal(basePreviewData.sections[0].content.heading, "Your Peaceful Escape in Tahiti");
  });

  it("handles Full Page vs Selected Section modes and hidden sections strictly by stable section ID", () => {
    const sections = createHomeSections();
    sections[1].isVisible = false;

    const full = resolvePreviewSections(sections, {
      mode: "full",
      selectedSectionId: "sec-split-home",
    });
    assert.deepEqual(
      full.sections.map((s) => s.id),
      ["sec-hero-home", "sec-highlights-home"]
    );
    assert.equal(full.selectedIsHidden, true);

    const selected = resolvePreviewSections(sections, {
      mode: "selected",
      selectedSectionId: "sec-split-home",
    });
    assert.deepEqual(
      selected.sections.map((s) => s.id),
      ["sec-split-home"]
    );
    assert.equal(selected.selectedIsHidden, true);
  });

  it("keeps selection stable by ID on structural delete", () => {
    const sections = createHomeSections();
    assert.equal(
      selectNextSectionAfterDelete(sections, "sec-hero-home", "sec-highlights-home"),
      "sec-highlights-home"
    );
    assert.equal(
      selectNextSectionAfterDelete(sections, "sec-split-home", "sec-split-home"),
      "sec-highlights-home"
    );
  });

  it("computes true-viewport proportional scaling, scaled footprint, and scaled scroll offsets", () => {
    assert.deepEqual(PREVIEW_VIEWPORT_WIDTHS, {
      desktop: 1440,
      tablet: 768,
      mobile: 390,
    });

    // Desktop 1440px fitted into 848px centre canvas -> (848 - 32) / 1440 = 0.5667
    const desktopScale = computeCanvasScale({
      zoom: "fit-width",
      viewport: "desktop",
      canvasWidth: 848,
      canvasHeight: 720,
    });
    assert.ok(desktopScale > 0.55 && desktopScale < 0.58);

    // Mobile 390px fitted into 848px centre canvas -> capped at 1.0 (100%)
    const mobileScale = computeCanvasScale({
      zoom: "fit-width",
      viewport: "mobile",
      canvasWidth: 848,
      canvasHeight: 720,
    });
    assert.equal(mobileScale, 1);

    // Fit Section scales down further when section height exceeds canvas height
    const fitSectionScale = computeCanvasScale({
      zoom: "fit-section",
      viewport: "desktop",
      canvasWidth: 1600,
      canvasHeight: 532,
      sectionHeight: 1000,
      padding: 32,
    });
    assert.equal(fitSectionScale, 0.5);

    const box = computeScaledFrameBox({
      viewport: "desktop",
      contentHeight: 4000,
      scale: 0.5,
    });
    assert.deepEqual(box, {
      unscaledWidth: 1440,
      unscaledHeight: 4000,
      scaledWidth: 720,
      scaledHeight: 2000,
    });

    // Scaled scroll offset accounts for scale factor
    assert.equal(
      computeScaledSectionScrollTop({
        sectionTopUnscaled: 1200,
        scale: 0.5,
        canvasPaddingTop: 16,
        inset: 12,
      }),
      604
    );

    assert.equal(
      computePreviewScrollTop({
        containerTop: 100,
        containerScrollTop: 0,
        targetTop: 500,
        padding: 12,
      }),
      388
    );
  });

  it("validates same-origin preview bridge messages and rejects untrusted or malformed payloads", () => {
    assert.equal(
      isTrustedPreviewOrigin("https://admin.lescalevanille.com", "https://admin.lescalevanille.com"),
      true
    );
    assert.equal(
      isTrustedPreviewOrigin("https://evil.example", "https://admin.lescalevanille.com"),
      false
    );

    const validSync = parseParentToFrameMessage({
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_SYNC",
      payload: {
        title: "Home",
        sections: createHomeSections(),
        mediaMap: {},
        locale: "en",
        previewMode: "full",
        selectedSectionId: "sec-hero-home",
      },
    });
    assert.ok(validSync);
    assert.equal(
      parseParentToFrameMessage({ channel: "wrong", type: "CMS_PREVIEW_SYNC" }),
      null
    );

    const validSelect = parseFrameToParentMessage({
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_SELECT",
      sectionId: "sec-split-home",
    });
    assert.deepEqual(validSelect, {
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_SELECT",
      sectionId: "sec-split-home",
    });

    const validMetrics = parseFrameToParentMessage({
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_METRICS",
      contentHeight: 2400.4,
      sectionRects: { "sec-split-home": { top: 680, height: 620 } },
    });
    assert.equal(validMetrics?.type, "CMS_PREVIEW_METRICS");
    assert.equal(parseFrameToParentMessage({ channel: CMS_PREVIEW_CHANNEL, type: "CMS_PREVIEW_SELECT", sectionId: "" }), null);
  });

  it("enforces full-screen workspace, authenticated iframe security, and strict SAMEORIGIN framing", () => {
    const shell = read("components/admin/AdminShell.tsx");
    assert.match(shell, /isFullScreenPageEditor/);
    assert.match(shell, /isEmbeddedPreviewFrame/);

    const editor = read("components/admin/pages/PageEditorClient.tsx");
    assert.match(editor, /Back to Website Pages/);
    assert.match(editor, /preview-frame/);
    assert.match(editor, /Full Page/);
    assert.match(editor, /Selected Section/);
    assert.match(editor, /Discard Unsaved/);
    assert.match(editor, /Preview \(Saved\)/);
    assert.match(editor, /isTrustedPreviewOrigin/);
    assert.doesNotMatch(editor, /window\.scrollTo/);

    const frameRoute = read("app/(admin)/admin/(protected)/pages/[pageId]/preview-frame/page.tsx");
    assert.match(frameRoute, /requireAdminSession/);
    assert.match(frameRoute, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);

    const nextConfig = read("next.config.ts");
    assert.match(nextConfig, /\/admin\/pages\/:pageId\/preview-frame/);
    assert.match(nextConfig, /frame-ancestors 'self'/);

    const proxy = read("proxy.ts");
    assert.match(proxy, /isEmbeddedPreviewFrame/);
    assert.match(proxy, /SAMEORIGIN/);
  });
});
