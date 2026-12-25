import type { CmsSectionPayload } from "@/types/cms";
import type { CmsRenderData, CmsResolvedMedia } from "./render-types";
import type { PublicLocale } from "@/lib/i18n/config";
import type { BookingComReviewConfig } from "@/types/domain";

export type CmsPreviewMode = "full" | "selected";

export interface PreviewSectionResolution {
  sections: CmsSectionPayload[];
  selectedIsHidden: boolean;
  emptyReason: "no_visible_sections" | "no_selection" | null;
}

/**
 * Resolves which sections should be rendered in the CMS preview for a given
 * preview mode (`full` vs `selected`) strictly by stable section ID.
 *
 * - Deleted draft sections (`isDeletedDraft`) are always excluded.
 * - In `full` mode, hidden sections (`!isVisible`) stay hidden to match live output.
 * - In `selected` mode, the selected section is rendered even when hidden,
 *   alongside `selectedIsHidden: true` so the editor can show a clear indicator.
 */
export function resolvePreviewSections(
  allSections: CmsSectionPayload[],
  options: {
    mode: CmsPreviewMode;
    selectedSectionId: string | null;
  }
): PreviewSectionResolution {
  const active = allSections.filter((s) => !s.isDeletedDraft);

  if (options.mode === "selected") {
    if (!options.selectedSectionId) {
      return {
        sections: [],
        selectedIsHidden: false,
        emptyReason: "no_selection",
      };
    }
    const match = active.find((s) => s.id === options.selectedSectionId) ?? null;
    if (!match) {
      return {
        sections: [],
        selectedIsHidden: false,
        emptyReason: "no_selection",
      };
    }
    return {
      sections: [match],
      selectedIsHidden: !match.isVisible,
      emptyReason: null,
    };
  }

  const visible = active.filter((s) => s.isVisible);
  const selectedMatch = options.selectedSectionId
    ? active.find((s) => s.id === options.selectedSectionId) ?? null
    : null;

  return {
    sections: visible,
    selectedIsHidden: Boolean(selectedMatch && !selectedMatch.isVisible),
    emptyReason: visible.length === 0 ? "no_visible_sections" : null,
  };
}

/**
 * Computes the target `scrollTop` inside the preview scroll container so
 * scrolling stays strictly confined to the preview container and never scrolls
 * the outer admin page.
 */
export function computePreviewScrollTop({
  containerTop,
  containerScrollTop,
  targetTop,
  padding = 12,
}: {
  containerTop: number;
  containerScrollTop: number;
  targetTop: number;
  padding?: number;
}): number {
  const raw = containerScrollTop + (targetTop - containerTop) - padding;
  return Math.max(0, Math.round(raw));
}

/**
 * Determines the next selected section ID after removing a section from the
 * active draft list, keeping selection stable by ID when another section is deleted.
 */
export function selectNextSectionAfterDelete(
  activeSections: CmsSectionPayload[],
  deletedId: string,
  currentSelectedId: string | null
): string | null {
  if (currentSelectedId !== deletedId) {
    return currentSelectedId;
  }
  const idx = activeSections.findIndex((s) => s.id === deletedId);
  const remaining = activeSections.filter((s) => s.id !== deletedId);
  if (remaining.length === 0) return null;
  if (idx < 0) return remaining[0].id;
  return remaining[Math.min(idx, remaining.length - 1)].id;
}

/**
 * Builds the live preview `CmsRenderData` directly from unsaved editor draft
 * state without mutating `basePreviewData`.
 */
export function buildDraftPreviewData(
  basePreviewData: CmsRenderData,
  draft: {
    title: string;
    sections: CmsSectionPayload[];
    mediaMap: Record<string, CmsResolvedMedia>;
    locale: PublicLocale;
    bookingComReview?: BookingComReviewConfig | null;
  }
): CmsRenderData {
  return {
    ...basePreviewData,
    title: draft.title,
    locale: draft.locale,
    sections: draft.sections,
    mediaMap: draft.mediaMap,
    bookingComReview:
      draft.bookingComReview !== undefined
        ? draft.bookingComReview
        : basePreviewData.bookingComReview,
  };
}
