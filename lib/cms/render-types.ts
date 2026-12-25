import type { CmsSectionPayload, CmsSectionType } from "@/types/cms";
import type {
  BookingComReviewConfig,
  PublicExperienceItem,
  PublicFaqItem,
  PublicGalleryData,
  PublicMediaItem,
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicRoomSummary,
} from "@/types/domain";

export interface CmsResolvedMedia {
  id: string;
  url: string;
  alt: string;
  caption?: string | null;
}

export interface CmsReviewCard {
  id: string;
  title: string;
  author: string;
  source: string;
  quote: string;
  rating: number;
}

export interface CmsPageSeo {
  title?: string | null;
  description?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImageUrl?: string | null;
  ogImageAlt?: string | null;
  canonicalPath?: string | null;
  noindex?: boolean;
}

export interface CmsRenderData {
  pageId: string;
  slug: string;
  title: string;
  pageType: string;
  locale?: "en" | "fr";
  versionNumber?: number;
  sections: CmsSectionPayload[];
  mediaMap: Record<string, CmsResolvedMedia>;
  properties: PublicPropertyCard[];
  primaryProperty: PublicPropertyDetail | null;
  activeProperty?: PublicPropertyDetail | null;
  activeRoom?: PublicRoomSummary | null;
  activeRoomGallery?: PublicMediaItem[];
  experiences: PublicExperienceItem[];
  gallery: PublicGalleryData;
  faqs: PublicFaqItem[];
  reviews: CmsReviewCard[];
  seo: CmsPageSeo | null;
  bookingComReview?: BookingComReviewConfig | null;
}

export function normalizeSnapshotSections(rawSnapshot: unknown): CmsSectionPayload[] {
  if (!Array.isArray(rawSnapshot)) return [];
  const sections: CmsSectionPayload[] = [];
  for (const [idx, entry] of rawSnapshot.entries()) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const sectionType = String(obj.section_type ?? obj.sectionType ?? "") as CmsSectionType;
    if (!sectionType) continue;
    sections.push({
      id: String(obj.id ?? `sec-${idx}`),
      sectionType,
      variant: (obj.variant as string | null | undefined) ?? null,
      sortOrder: typeof obj.sort_order === "number"
        ? obj.sort_order
        : typeof obj.sortOrder === "number"
          ? obj.sortOrder
          : idx,
      isVisible: obj.is_visible === undefined && obj.isVisible === undefined
        ? true
        : Boolean(obj.is_visible ?? obj.isVisible),
      content:
        obj.content && typeof obj.content === "object"
          ? (obj.content as Record<string, unknown>)
          : obj.draft_content && typeof obj.draft_content === "object"
            ? (obj.draft_content as Record<string, unknown>)
            : {},
    });
  }
  return sections.sort((a, b) => a.sortOrder - b.sortOrder);
}
