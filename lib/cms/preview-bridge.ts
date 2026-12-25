import type { CmsSectionPayload } from "@/types/cms";
import type { CmsResolvedMedia } from "./render-types";
import type { CmsPreviewMode } from "./preview-state";
import type { PublicLocale } from "@/lib/i18n/config";
import type { BookingComReviewConfig } from "@/types/domain";

export const CMS_PREVIEW_CHANNEL = "lescale-cms-preview-v1" as const;

export interface PreviewSectionRect {
  top: number;
  height: number;
}

export interface CmsPreviewSyncPayload {
  title: string;
  sections: CmsSectionPayload[];
  mediaMap: Record<string, CmsResolvedMedia>;
  locale: PublicLocale;
  previewMode: CmsPreviewMode;
  selectedSectionId: string | null;
  bookingComReview?: BookingComReviewConfig | null;
}

export type ParentToFrameMessage = {
  channel: typeof CMS_PREVIEW_CHANNEL;
  type: "CMS_PREVIEW_SYNC";
  payload: CmsPreviewSyncPayload;
};

export type FrameToParentMessage =
  | {
      channel: typeof CMS_PREVIEW_CHANNEL;
      type: "CMS_PREVIEW_READY";
    }
  | {
      channel: typeof CMS_PREVIEW_CHANNEL;
      type: "CMS_PREVIEW_SELECT";
      sectionId: string;
    }
  | {
      channel: typeof CMS_PREVIEW_CHANNEL;
      type: "CMS_PREVIEW_METRICS";
      contentHeight: number;
      sectionRects: Record<string, PreviewSectionRect>;
    };

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

export function isTrustedPreviewOrigin(
  eventOrigin: string,
  expectedOrigin: string
): boolean {
  return Boolean(eventOrigin && expectedOrigin && eventOrigin === expectedOrigin);
}

export function parseParentToFrameMessage(
  data: unknown
): ParentToFrameMessage | null {
  if (!isRecord(data)) return null;
  if (data.channel !== CMS_PREVIEW_CHANNEL) return null;
  if (data.type !== "CMS_PREVIEW_SYNC") return null;
  if (!isRecord(data.payload)) return null;

  const p = data.payload;
  if (typeof p.title !== "string") return null;
  if (!Array.isArray(p.sections)) return null;
  if (!isRecord(p.mediaMap)) return null;
  if (p.locale !== "en" && p.locale !== "fr") return null;
  if (p.previewMode !== "full" && p.previewMode !== "selected") return null;
  if (p.selectedSectionId !== null && typeof p.selectedSectionId !== "string") {
    return null;
  }

  return {
    channel: CMS_PREVIEW_CHANNEL,
    type: "CMS_PREVIEW_SYNC",
    payload: {
      title: p.title,
      sections: p.sections as CmsSectionPayload[],
      mediaMap: p.mediaMap as Record<string, CmsResolvedMedia>,
      locale: p.locale,
      previewMode: p.previewMode,
      selectedSectionId: p.selectedSectionId,
      bookingComReview:
        p.bookingComReview === undefined || p.bookingComReview === null
          ? null
          : (p.bookingComReview as BookingComReviewConfig),
    },
  };
}

export function parseFrameToParentMessage(
  data: unknown
): FrameToParentMessage | null {
  if (!isRecord(data)) return null;
  if (data.channel !== CMS_PREVIEW_CHANNEL) return null;

  if (data.type === "CMS_PREVIEW_READY") {
    return { channel: CMS_PREVIEW_CHANNEL, type: "CMS_PREVIEW_READY" };
  }

  if (data.type === "CMS_PREVIEW_SELECT") {
    if (typeof data.sectionId !== "string" || !data.sectionId.trim()) {
      return null;
    }
    return {
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_SELECT",
      sectionId: data.sectionId,
    };
  }

  if (data.type === "CMS_PREVIEW_METRICS") {
    if (
      typeof data.contentHeight !== "number" ||
      !Number.isFinite(data.contentHeight) ||
      data.contentHeight < 0
    ) {
      return null;
    }
    if (!isRecord(data.sectionRects)) return null;
    const rects: Record<string, PreviewSectionRect> = {};
    for (const [id, rect] of Object.entries(data.sectionRects)) {
      if (
        isRecord(rect) &&
        typeof rect.top === "number" &&
        Number.isFinite(rect.top) &&
        typeof rect.height === "number" &&
        Number.isFinite(rect.height) &&
        rect.height >= 0
      ) {
        rects[id] = { top: rect.top, height: rect.height };
      }
    }
    return {
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_METRICS",
      contentHeight: Math.round(data.contentHeight),
      sectionRects: rects,
    };
  }

  return null;
}
