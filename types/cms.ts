export const SUPPORTED_SECTION_TYPES = [
  "hero_full",
  "hero_minimal",
  "amenities_strip",
  "editorial_split",
  "property_grid",
  "room_showcase",
  "highlights_grid",
  "philosophy_band",
  "gallery_preview",
  "gallery_filterable",
  "experiences_grid",
  "reviews_grid",
  "faq_accordion",
  "location_map",
  "policies_grid",
  "cta_band",
] as const;

export type CmsSectionType = (typeof SUPPORTED_SECTION_TYPES)[number];

export type SurfaceTone = "ivory" | "white" | "vanilla" | "forest";

export interface CmsSectionPayload {
  id: string;
  sectionType: CmsSectionType;
  variant?: string;
  sortOrder: number;
  isVisible: boolean;
  tone?: SurfaceTone;
  content: Record<string, unknown>;
}
