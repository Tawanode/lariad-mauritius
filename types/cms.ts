export const SUPPORTED_SECTION_TYPES = [
  "hero_full",
  "hero_minimal",
  "amenities_strip",
  "highlights_grid",
  "editorial_split",
  "property_showcase",
  "property_grid",
  "room_showcase",
  "room_listing",
  "amenities_grid",
  "gallery_preview",
  "gallery_filterable",
  "experiences_grid",
  "reviews_grid",
  "faq_accordion",
  "location_map",
  "policies_grid",
  "contact_info",
  "contact_enquiry_form",
  "featured_content",
  "cta_band",
] as const;

export type CmsSectionType = (typeof SUPPORTED_SECTION_TYPES)[number];

export type CmsPageType =
  | "home"
  | "properties_index"
  | "property_detail"
  | "property_detail_template"
  | "property_rooms_template"
  | "room_detail_template"
  | "rooms"
  | "experiences"
  | "gallery"
  | "about"
  | "contact"
  | "custom";

export type SurfaceTone = "ivory" | "white" | "vanilla" | "forest";
export type SectionSpacing = "compact" | "default" | "generous";
export type SectionAlignment = "left" | "center";
export type ImagePosition = "left" | "right";
export type MediaAspectRatio = "4:3" | "4:5" | "16:10" | "square";

export interface CmsCta {
  label: string;
  href: string;
  variant?: "primary" | "vanilla" | "outline-light" | "outline-dark";
}

export interface CmsRepeatableItem {
  id: string;
  icon?: string;
  label?: string;
  title?: string;
  description?: string;
  mediaAssetId?: string;
  imageAlt?: string;
  linkLabel?: string;
  linkHref?: string;
}

export interface CmsSectionPayload {
  id: string;
  sectionType: CmsSectionType;
  variant?: string | null;
  sortOrder: number;
  isVisible: boolean;
  isDeletedDraft?: boolean;
  tone?: SurfaceTone;
  content: Record<string, unknown>;
}
