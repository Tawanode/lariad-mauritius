import { z } from "zod";
import { SUPPORTED_SECTION_TYPES, type CmsSectionType } from "@/types/cms";

/**
 * Strict URL validator preventing `javascript:` / `data:` XSS injection
 * in CMS-managed links and buttons.
 */
export const safeHrefSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value.startsWith("/") ||
      value.startsWith("#") ||
      value.startsWith("https://") ||
      value.startsWith("http://") ||
      value.startsWith("tel:") ||
      value.startsWith("mailto:"),
    { message: "Link must be a relative path or an https/http/tel/mailto URL." }
  );

export const surfaceToneSchema = z.enum([
  "ivory",
  "white",
  "vanilla",
  "forest",
]);

export const ctaSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: safeHrefSchema,
  variant: z
    .enum(["primary", "vanilla", "outline-light", "outline-dark"])
    .default("primary"),
});

/**
 * Typed section registry foundation (Phase 4 CMS editor will expand per-variant schemas).
 * Unrestricted raw HTML / script content is explicitly disallowed.
 */
export const SECTION_REGISTRY_META: Record<
  CmsSectionType,
  { label: string; description: string; allowsRawHtml: false }
> = {
  hero_full: {
    label: "Full-Screen Hero",
    description: "Primary photographic hero with headline and up to two CTAs.",
    allowsRawHtml: false,
  },
  hero_minimal: {
    label: "Text-Only Header",
    description: "Compact editorial introduction for inner pages.",
    allowsRawHtml: false,
  },
  amenities_strip: {
    label: "Amenities Strip",
    description: "Compact horizontal list of verified property benefits.",
    allowsRawHtml: false,
  },
  editorial_split: {
    label: "Image & Text Split",
    description: "Balanced two-column storytelling section.",
    allowsRawHtml: false,
  },
  property_grid: {
    label: "Property Grid",
    description: "Displays published properties from the database.",
    allowsRawHtml: false,
  },
  room_showcase: {
    label: "Accommodation Showcase",
    description: "Alternating editorial room category cards.",
    allowsRawHtml: false,
  },
  highlights_grid: {
    label: "Highlights Grid",
    description: "Three-column icon, heading, and concise summary.",
    allowsRawHtml: false,
  },
  philosophy_band: {
    label: "Editorial Statement",
    description: "Centered typography band on vanilla or forest tone.",
    allowsRawHtml: false,
  },
  gallery_preview: {
    label: "Gallery Preview",
    description: "Compact curated photograph row linking to full gallery.",
    allowsRawHtml: false,
  },
  gallery_filterable: {
    label: "Filterable Gallery",
    description: "Interactive category-filtered gallery with lightbox.",
    allowsRawHtml: false,
  },
  experiences_grid: {
    label: "Experiences Grid",
    description: "Nearby Tahiti attractions and verified distances.",
    allowsRawHtml: false,
  },
  reviews_grid: {
    label: "Guest Highlights",
    description: "Verified guest review highlights.",
    allowsRawHtml: false,
  },
  faq_accordion: {
    label: "FAQ Accordion",
    description: "Accessible server-rendered questions and answers.",
    allowsRawHtml: false,
  },
  location_map: {
    label: "Location & Map",
    description: "Address details paired with click-to-load Google Maps.",
    allowsRawHtml: false,
  },
  policies_grid: {
    label: "Policies Grid",
    description: "Check-in, smoking, pets, and house guidelines.",
    allowsRawHtml: false,
  },
  cta_band: {
    label: "Call to Action Band",
    description: "Focused enquiry or accommodation navigation strip.",
    allowsRawHtml: false,
  },
};

export const baseSectionSchema = z.object({
  id: z.string().uuid(),
  sectionType: z.enum(SUPPORTED_SECTION_TYPES),
  variant: z.string().max(40).optional(),
  sortOrder: z.number().int().min(0),
  isVisible: z.boolean(),
  tone: surfaceToneSchema.optional(),
});
