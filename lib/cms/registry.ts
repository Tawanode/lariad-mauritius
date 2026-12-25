import { z } from "zod";
import type { CmsSectionType } from "../../types/cms";

export const CMS_SECTION_TYPES = [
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

export const RESERVED_PUBLIC_SLUGS = new Set([
  "",
  "home",
  "admin",
  "api",
  "properties",
  "rooms",
  "experiences",
  "gallery",
  "about",
  "contact",
  "booking",
  "auth",
  "login",
  "logout",
  "forgot-password",
  "reset-password",
  "sitemap",
  "sitemap.xml",
  "robots",
  "robots.txt",
  "favicon.ico",
  "images",
  "_next",
  "preview",
  "template-property-detail",
  "template-property-rooms",
  "template-room-detail",
]);

export function isReservedPublicSlug(rawSlug: string): boolean {
  const normalized = rawSlug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!normalized) return true;
  if (RESERVED_PUBLIC_SLUGS.has(normalized)) return true;
  const firstSegment = normalized.split("/")[0];
  return RESERVED_PUBLIC_SLUGS.has(firstSegment);
}

export const cmsSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(80, "Slug must be 80 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and single hyphens only."
  );

export function containsUnsafeMarkup(value: string): boolean {
  return /<\s*(script|iframe|object|embed|style|svg)\b|on[a-z]+\s*=|javascript:|data:\s*text\/html/i.test(
    value
  );
}

const safePlainText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !containsUnsafeMarkup(v), {
      message: "Raw HTML, scripts, and inline event handlers are not allowed.",
    });

/**
 * Strict URL validator preventing `javascript:` / `data:` / protocol-relative XSS
 * in CMS-managed links and buttons.
 */
export const safeHrefSchema = z
  .string()
  .trim()
  .min(1, "Link URL is required.")
  .max(500)
  .refine(
    (value) => {
      if (value.startsWith("//") || value.includes("..")) return false;
      return (
        value.startsWith("/") ||
        value.startsWith("#") ||
        value.startsWith("https://") ||
        value.startsWith("http://") ||
        value.startsWith("tel:") ||
        value.startsWith("mailto:")
      );
    },
    { message: "Link must be a safe relative path or https/http/tel/mailto URL." }
  );

export const uuidSchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Invalid identifier."
  );

export const optionalUuidSchema = z
  .union([uuidSchema, z.literal(""), z.null(), z.undefined()])
  .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : undefined))
  .optional();

export const surfaceToneSchema = z.enum(["ivory", "white", "vanilla", "forest"]);
export const spacingPresetSchema = z.enum(["compact", "default", "generous"]);
export const alignmentSchema = z.enum(["left", "center"]);
export const imagePositionSchema = z.enum(["left", "right"]);
export const aspectRatioSchema = z.enum(["4:3", "4:5", "16:10", "square"]);

export const ctaSchema = z.object({
  label: safePlainText(60).refine((v) => v.length >= 1, "Button label is required."),
  labelFr: safePlainText(80).optional(),
  href: safeHrefSchema,
  variant: z
    .enum(["primary", "vanilla", "outline-light", "outline-dark"])
    .default("primary"),
});

export const optionalCtaSchema = z
  .union([ctaSchema, z.null(), z.undefined()])
  .transform((v) => v ?? undefined)
  .optional();

export const repeatableItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  icon: safePlainText(40).optional(),
  label: safePlainText(80).optional(),
  labelFr: safePlainText(80).optional(),
  title: safePlainText(140).optional(),
  titleFr: safePlainText(140).optional(),
  description: safePlainText(800).optional(),
  descriptionFr: safePlainText(800).optional(),
  mediaAssetId: optionalUuidSchema,
  imageAlt: safePlainText(220).optional(),
  imageAltFr: safePlainText(220).optional(),
  linkLabel: safePlainText(60).optional(),
  linkLabelFr: safePlainText(60).optional(),
  linkHref: safeHrefSchema.optional().or(z.literal("")),
  isVisible: z.boolean().optional(),
  translationLocked: z.boolean().optional(),
});

export const collectionConfigSchema = z
  .object({
    mode: z.enum(["auto", "curated"]).default("auto"),
    itemIds: z.array(z.string().trim().min(1).max(80)).max(60).default([]),
    hiddenIds: z.array(z.string().trim().min(1).max(80)).max(60).optional(),
  })
  .optional();

export const APPROVED_ICON_OPTIONS = [
  "Plane",
  "UtensilsCrossed",
  "Bath",
  "Wind",
  "Wifi",
  "Car",
  "Trees",
  "Sparkles",
  "ShieldCheck",
  "Clock",
  "MapPin",
  "Phone",
  "MessageCircle",
  "Home",
  "Compass",
  "Sun",
  "Languages",
  "CigaretteOff",
  "PawPrint",
  "FileText",
] as const;

export const baseContentSchema = z.object({
  tone: surfaceToneSchema.optional(),
  spacing: spacingPresetSchema.optional(),
  alignment: alignmentSchema.optional(),
  imagePosition: imagePositionSchema.optional(),
  aspectRatio: aspectRatioSchema.optional(),
  eyebrow: safePlainText(100).optional(),
  eyebrowFr: safePlainText(120).optional(),
  heading: safePlainText(160).optional(),
  headingFr: safePlainText(180).optional(),
  subheading: safePlainText(600).optional(),
  subheadingFr: safePlainText(700).optional(),
  breadcrumbLabel: safePlainText(80).optional(),
  breadcrumbLabelFr: safePlainText(80).optional(),
  body: z.array(safePlainText(1600)).max(8).optional(),
  bodyFr: z.array(safePlainText(1800)).max(8).optional(),
  mediaAssetId: optionalUuidSchema,
  imageAlt: safePlainText(240).optional(),
  imageAltFr: safePlainText(240).optional(),
  primaryCta: optionalCtaSchema,
  secondaryCta: optionalCtaSchema,
  items: z.array(repeatableItemSchema).max(24).optional(),
  collectionConfig: collectionConfigSchema,
  policySource: z.enum(["property", "override"]).optional(),
  translationLocked: z.boolean().optional(),
  useCollection: z.boolean().optional(),
  maxItems: z.number().int().min(1).max(24).optional(),
  showArrivalBox: z.boolean().optional(),
  showCategoryFilters: z.boolean().optional(),
  showPropertyFilter: z.boolean().optional(),
  sortBy: z.enum(["primary_first", "name_asc", "newest"]).optional(),
  faqScope: z.enum(["home", "rooms", "experiences", "contact", "all"]).optional(),
});

export const SECTION_REGISTRY_META: Record<
  CmsSectionType,
  {
    label: string;
    description: string;
    category: "hero" | "editorial" | "collections" | "utility" | "conversion";
    variants: string[];
    allowedTones: Array<"ivory" | "white" | "vanilla" | "forest">;
    supportsMedia: boolean;
    supportsItems: boolean;
    supportsCtas: boolean;
    allowsRawHtml: false;
  }
> = {
  hero_full: {
    label: "Full-Screen Hero",
    description: "Photographic hero with headline, background image, and up to two CTAs.",
    category: "hero",
    variants: ["homepage", "inner_page"],
    allowedTones: ["forest"],
    supportsMedia: true,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  hero_minimal: {
    label: "Text-Only Header",
    description: "Compact editorial introduction (centered, left, or split photo).",
    category: "hero",
    variants: ["breadcrumb_center", "breadcrumb_left", "split_photo"],
    allowedTones: ["ivory", "white"],
    supportsMedia: true,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  amenities_strip: {
    label: "Highlights Strip",
    description: "Compact horizontal bar of up to six verified property highlights.",
    category: "editorial",
    variants: ["default"],
    allowedTones: ["ivory", "white", "vanilla"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  highlights_grid: {
    label: "Highlights Grid",
    description: "Three-column photo or icon benefit cards with optional links.",
    category: "editorial",
    variants: ["photo_cards", "icon_cards"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  editorial_split: {
    label: "Image & Text Split",
    description: "Balanced two-column storytelling section with image placement control.",
    category: "editorial",
    variants: ["default"],
    allowedTones: ["ivory", "white", "vanilla"],
    supportsMedia: true,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  property_showcase: {
    label: "Property Showcase",
    description: "Featured or contextual single-property header sourced from Properties.",
    category: "collections",
    variants: ["detail_header", "featured"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  property_grid: {
    label: "Property Grid",
    description: "Adaptive grid of published properties from the Properties module.",
    category: "collections",
    variants: ["adaptive"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  room_showcase: {
    label: "Room Showcase",
    description: "Alternating accommodation preview cards or room detail header.",
    category: "collections",
    variants: ["alternating", "detail_header"],
    allowedTones: ["white", "ivory"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  room_listing: {
    label: "Room Listing",
    description: "Detailed published accommodation list sourced from Rooms & Accommodation.",
    category: "collections",
    variants: ["detailed", "property_scoped"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  amenities_grid: {
    label: "Amenities Grid",
    description: "Grouped or compact grid of verified amenities from the catalog.",
    category: "collections",
    variants: ["grouped", "compact_grid"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  gallery_preview: {
    label: "Gallery Preview",
    description: "Curated preview row of published photographs linking to the full gallery.",
    category: "collections",
    variants: ["editorial_five"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  gallery_filterable: {
    label: "Filterable Gallery",
    description: "Interactive category- and property-filtered gallery with lightbox.",
    category: "collections",
    variants: ["default"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  experiences_grid: {
    label: "Experiences Grid",
    description: "Nearby Tahiti attractions and verified distances from Experiences.",
    category: "collections",
    variants: ["homepage_arrival", "full_guide"],
    allowedTones: ["white", "ivory"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  reviews_grid: {
    label: "Guest Reviews",
    description: "Verified guest review highlights from Reviews management.",
    category: "collections",
    variants: ["three_col"],
    allowedTones: ["white", "ivory"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  faq_accordion: {
    label: "FAQ Accordion",
    description: "Accessible expandable questions sourced from FAQs management.",
    category: "utility",
    variants: ["default"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  location_map: {
    label: "Location & Directions",
    description: "Verified property address paired with click-to-load Google Maps.",
    category: "utility",
    variants: ["default"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  policies_grid: {
    label: "Property Policies",
    description: "Check-in, smoking, pet, and house rules from property records.",
    category: "utility",
    variants: ["three_col"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  contact_info: {
    label: "Contact Information",
    description: "Direct WhatsApp, telephone, and address cards.",
    category: "utility",
    variants: ["three_col"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  contact_enquiry_form: {
    label: "Contact Enquiry Form",
    description: "Validated WhatsApp enquiry form preserving accessibility labels.",
    category: "conversion",
    variants: ["default"],
    allowedTones: ["white", "ivory"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: false,
    allowsRawHtml: false,
  },
  featured_content: {
    label: "Featured Content",
    description: "Editorial rows or cards with repeatable titles, copy, images, and links.",
    category: "editorial",
    variants: ["editorial_rows", "photo_cards"],
    allowedTones: ["ivory", "white"],
    supportsMedia: false,
    supportsItems: true,
    supportsCtas: true,
    allowsRawHtml: false,
  },
  cta_band: {
    label: "Call to Action Band",
    description: "Focused enquiry or accommodation navigation banner.",
    category: "conversion",
    variants: ["forest", "ivory", "vanilla"],
    allowedTones: ["forest", "ivory", "vanilla", "white"],
    supportsMedia: false,
    supportsItems: false,
    supportsCtas: true,
    allowsRawHtml: false,
  },
};

export const baseSectionSchema = z.object({
  id: uuidSchema,
  sectionType: z.enum(CMS_SECTION_TYPES),
  variant: z.string().max(40).optional().nullable(),
  sortOrder: z.number().int().min(0),
  isVisible: z.boolean(),
  tone: surfaceToneSchema.optional(),
  content: baseContentSchema,
});

export const cmsPageCreateSchema = z
  .object({
    title: safePlainText(120).refine((v) => v.length >= 2, "Page title is required."),
    slug: cmsSlugSchema,
    pageType: z.enum([
      "custom",
      "property_detail_template",
      "property_rooms_template",
      "room_detail_template",
    ]),
    propertyId: optionalUuidSchema,
    roomCategoryId: optionalUuidSchema,
    seoTitle: safePlainText(120).optional(),
    seoDescription: safePlainText(320).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.pageType === "custom" && isReservedPublicSlug(data.slug)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["slug"],
        message: `"${data.slug}" is a reserved route and cannot be used for a custom page.`,
      });
    }
    if (
      (data.pageType === "property_detail_template" ||
        data.pageType === "property_rooms_template") &&
      !data.propertyId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["propertyId"],
        message: "Select a property for this template override.",
      });
    }
    if (data.pageType === "room_detail_template" && !data.roomCategoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["roomCategoryId"],
        message: "Select an accommodation category for this template override.",
      });
    }
  });

export function createDefaultSectionContent(
  sectionType: CmsSectionType
): { variant: string; content: Record<string, unknown> } {
  switch (sectionType) {
    case "hero_full":
      return {
        variant: "inner_page",
        content: {
          tone: "forest",
          eyebrow: "FA'A'Ā, TAHITI",
          heading: "Welcome to L'Escale Vanille",
          subheading: "Peaceful self-catering stays near Tahiti-Faa'a Airport.",
          imageAlt: "L'Escale Vanille in Fa'a'ā, Tahiti",
          primaryCta: { label: "Enquire Now", href: "/contact#enquiry-form", variant: "vanilla" },
        },
      };
    case "hero_minimal":
      return {
        variant: "breadcrumb_center",
        content: {
          tone: "ivory",
          eyebrow: "L'ESCALE VANILLE",
          heading: "Page Heading",
          subheading: "A concise introduction for visitors exploring this page.",
        },
      };
    case "amenities_strip":
      return {
        variant: "default",
        content: {
          tone: "ivory",
          spacing: "compact",
          items: [
            { id: "hl-new-1", icon: "Wifi", label: "Free High-Speed Wi-Fi" },
            { id: "hl-new-2", icon: "Wind", label: "Air Conditioning" },
            { id: "hl-new-3", icon: "Car", label: "Free On-Site Parking" },
          ],
        },
      };
    case "editorial_split":
      return {
        variant: "default",
        content: {
          tone: "ivory",
          spacing: "default",
          imagePosition: "right",
          aspectRatio: "4:3",
          eyebrow: "HIGHLIGHT",
          heading: "Editorial Heading",
          body: ["Add concise, accurate information for guests here."],
        },
      };
    case "highlights_grid":
      return {
        variant: "icon_cards",
        content: {
          tone: "white",
          spacing: "default",
          eyebrow: "KEY BENEFITS",
          heading: "Why Stay With Us",
          subheading: "Share up to three concise advantages.",
          items: [
            { id: "item-1", icon: "Plane", title: "Easy Access", description: "Close to Tahiti-Faa'a Airport." },
            { id: "item-2", icon: "Trees", title: "Calm Setting", description: "Quiet residential garden grounds." },
          ],
        },
      };
    case "featured_content":
      return {
        variant: "editorial_rows",
        content: {
          tone: "ivory",
          spacing: "default",
          eyebrow: "FEATURED",
          heading: "Explore More",
          subheading: "Highlight key themes or seasonal details.",
          items: [
            { id: "fc-1", title: "Featured Item", description: "Add a clear, factual description." },
          ],
        },
      };
    case "property_showcase":
      return {
        variant: "detail_header",
        content: { tone: "ivory", spacing: "compact", eyebrow: "PROPERTY", heading: "", subheading: "" },
      };
    case "property_grid":
      return {
        variant: "adaptive",
        content: { tone: "ivory", spacing: "default", heading: "Our Properties", subheading: "", sortBy: "primary_first" },
      };
    case "room_showcase":
      return {
        variant: "alternating",
        content: { tone: "white", spacing: "default", eyebrow: "ACCOMMODATION", heading: "Our Apartments", subheading: "", maxItems: 4 },
      };
    case "room_listing":
      return {
        variant: "detailed",
        content: { tone: "ivory", spacing: "default", eyebrow: "APARTMENTS", heading: "Choose Your Apartment", subheading: "" },
      };
    case "amenities_grid":
      return {
        variant: "compact_grid",
        content: { tone: "white", spacing: "default", eyebrow: "FACILITIES", heading: "Included Amenities", subheading: "", useCollection: true },
      };
    case "gallery_preview":
      return {
        variant: "editorial_five",
        content: { tone: "ivory", spacing: "default", eyebrow: "GALLERY", heading: "Photo Preview", subheading: "", maxItems: 5, primaryCta: { label: "View Full Gallery", href: "/gallery", variant: "outline-dark" } },
      };
    case "gallery_filterable":
      return {
        variant: "default",
        content: { tone: "ivory", spacing: "compact", showCategoryFilters: true, showPropertyFilter: true },
      };
    case "experiences_grid":
      return {
        variant: "full_guide",
        content: { tone: "white", spacing: "default", eyebrow: "EXPERIENCES", heading: "Nearby Attractions", subheading: "", maxItems: 6, showArrivalBox: false },
      };
    case "reviews_grid":
      return {
        variant: "three_col",
        content: { tone: "white", spacing: "default", eyebrow: "REVIEWS", heading: "What Our Guests Say", subheading: "", maxItems: 3 },
      };
    case "faq_accordion":
      return {
        variant: "default",
        content: { tone: "ivory", spacing: "default", eyebrow: "FAQ", heading: "Frequently Asked Questions", subheading: "", faqScope: "home" },
      };
    case "location_map":
      return {
        variant: "default",
        content: { tone: "ivory", spacing: "default", eyebrow: "LOCATION", heading: "Location & Directions", subheading: "" },
      };
    case "policies_grid":
      return {
        variant: "three_col",
        content: { tone: "white", spacing: "default", eyebrow: "POLICIES", heading: "Stay Policies", subheading: "", useCollection: true },
      };
    case "contact_info":
      return {
        variant: "three_col",
        content: { tone: "ivory", spacing: "compact", eyebrow: "CONTACT", heading: "Speak With Us Directly", subheading: "" },
      };
    case "contact_enquiry_form":
      return {
        variant: "default",
        content: { tone: "white", spacing: "default", eyebrow: "ENQUIRY", heading: "Enquire About Your Stay", subheading: "" },
      };
    case "cta_band":
    default:
      return {
        variant: "forest",
        content: {
          tone: "forest",
          spacing: "default",
          heading: "Ready to Plan Your Stay?",
          subheading: "Reach out directly for availability and arrival information.",
          primaryCta: { label: "Enquire Now", href: "/contact#enquiry-form", variant: "vanilla" },
        },
      };
  }
}

const MEDIA_KEY_NAMES = new Set([
  "mediaAssetId",
  "backgroundMediaId",
  "imageMediaId",
  "mediaId",
  "ogMediaId",
]);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function extractMediaIdsFromValue(doc: unknown, out: Set<string> = new Set()): Set<string> {
  if (!doc || typeof doc !== "object") return out;
  if (Array.isArray(doc)) {
    for (const item of doc) {
      extractMediaIdsFromValue(item, out);
    }
    return out;
  }
  for (const [key, val] of Object.entries(doc as Record<string, unknown>)) {
    if (MEDIA_KEY_NAMES.has(key) && typeof val === "string" && UUID_RE.test(val.trim())) {
      out.add(val.trim());
    } else if (val && typeof val === "object") {
      extractMediaIdsFromValue(val, out);
    }
  }
  return out;
}

export function extractMediaIdsFromSections(
  sections: Array<{ content?: Record<string, unknown>; draftContent?: Record<string, unknown> }>
): string[] {
  const out = new Set<string>();
  for (const section of sections) {
    if (section.content) extractMediaIdsFromValue(section.content, out);
    if (section.draftContent) extractMediaIdsFromValue(section.draftContent, out);
  }
  return Array.from(out);
}
