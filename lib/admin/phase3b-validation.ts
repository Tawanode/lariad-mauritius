import { z } from "zod";

const uuidSchema = z.string().uuid("Invalid identifier.");

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(80, "Slug must be 80 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and single hyphens only."
  );

const canonicalPathSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((val) => {
    if (!val) return true;
    if (!val.startsWith("/") || val.startsWith("//")) return false;
    if (val.includes("..") || /\s/.test(val)) return false;
    return val.length <= 240;
  }, "Canonical path must start with '/', avoid '..', and contain no spaces.");

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => !v || z.string().uuid().safeParse(v).success, "Invalid identifier.");

/**
 * Validates internal relative paths or safe https:// / mailto: / tel: URLs.
 * Strictly blocks javascript:, data:, vbscript:, and protocol-relative // URLs.
 */
export function isSafeLinkUrl(raw: string): boolean {
  const val = raw.trim();
  if (!val) return false;
  if (val.startsWith("/")) {
    return !val.startsWith("//") && !val.includes("..") && !/\s/.test(val);
  }
  try {
    const parsed = new URL(val);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

export const safeHrefSchema = z
  .string()
  .trim()
  .min(1, "URL is required.")
  .max(400)
  .refine(isSafeLinkUrl, "Enter a valid relative path (/) or https:// URL.");

export const optionalSafeHrefSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => !v || isSafeLinkUrl(v), "Enter a valid relative path or https:// URL.");

export const optionalHttpsUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => {
    if (!v) return true;
    try {
      const parsed = new URL(v);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid https:// URL.");

/**
 * Rejects raw HTML/script tags inside structured plain-text editorial fields.
 */
export function containsUnsafeMarkup(value: string): boolean {
  return /<\s*(script|iframe|object|embed|style|svg|on\w+\s*=)/i.test(value);
}

const safePlainText = (minLen: number, maxLen: number, label: string) =>
  z
    .string()
    .trim()
    .min(minLen, `${label} is required.`)
    .max(maxLen, `${label} must be ${maxLen} characters or fewer.`)
    .refine(
      (v) => !containsUnsafeMarkup(v),
      `${label} cannot contain HTML scripts or embedded markup.`
    );

export const amenityInputSchema = z.object({
  name: safePlainText(2, 80, "Amenity name"),
  slug: slugSchema,
  category: safePlainText(2, 60, "Category"),
  iconKey: z.string().trim().min(1).max(40).default("Sparkles"),
  scope: z.enum(["private", "shared", "on_site", "service", "safety"]).default("private"),
});

export const experienceInputSchema = z.object({
  title: safePlainText(2, 120, "Experience title"),
  slug: slugSchema,
  category: optionalTrimmed(80),
  shortDescription: optionalTrimmed(400),
  description: optionalTrimmed(4000),
  locationLabel: optionalTrimmed(120),
  distanceLabel: optionalTrimmed(60),
  travelTimeLabel: optionalTrimmed(60),
  transportInfo: optionalTrimmed(240),
  directionsUrl: optionalHttpsUrlSchema,
  mediaAssetId: optionalUuid,
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(0),
  propertyLinks: z
    .array(
      z.object({
        propertyId: uuidSchema,
        distanceOverride: optionalTrimmed(60),
        travelTimeOverride: optionalTrimmed(60),
      })
    )
    .default([]),
});

export const galleryCategoryInputSchema = z.object({
  name: safePlainText(2, 60, "Category name"),
  slug: slugSchema,
  sortOrder: z.coerce.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const galleryItemInputSchema = z.object({
  mediaAssetId: uuidSchema,
  propertyId: optionalUuid,
  roomCategoryId: optionalUuid,
  galleryCategoryId: optionalUuid,
  caption: optionalTrimmed(240),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const reviewInputSchema = z.object({
  propertyId: optionalUuid,
  title: optionalTrimmed(120),
  authorName: optionalTrimmed(100),
  sourceLabel: optionalTrimmed(80),
  sourceUrl: optionalHttpsUrlSchema,
  reviewDate: optionalTrimmed(20),
  quote: safePlainText(5, 2000, "Review text"),
  rating: z
    .union([z.coerce.number().min(0).max(10), z.literal(""), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
  language: z.enum(["en", "fr"]).default("en"),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const faqInputSchema = z.object({
  propertyId: optionalUuid,
  roomCategoryId: optionalUuid,
  pageScope: z.enum(["home", "rooms", "experiences", "contact", "global", "property"]),
  category: optionalTrimmed(60),
  question: safePlainText(5, 240, "Question"),
  answer: safePlainText(5, 3000, "Answer"),
  ctaLabel: optionalTrimmed(60),
  ctaHref: optionalSafeHrefSchema,
  language: z.enum(["en", "fr"]).default("en"),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "resolved", "archived"]),
  internalNotes: optionalTrimmed(3000),
});

export const seoRecordInputSchema = z.object({
  entityType: z.enum(["cms_page", "property", "room_category"]),
  entityId: uuidSchema,
  locale: z.enum(["en", "fr"]).default("en"),
  draftTitle: optionalTrimmed(120),
  draftDescription: optionalTrimmed(320),
  draftOgTitle: optionalTrimmed(120),
  draftOgDescription: optionalTrimmed(320),
  canonicalPath: canonicalPathSchema,
  ogMediaId: optionalUuid,
  noindex: z.boolean().default(false),
});

export const slugRedirectInputSchema = z.object({
  sourcePath: z
    .string()
    .trim()
    .min(2)
    .max(240)
    .refine(
      (v) => v.startsWith("/") && !v.startsWith("//") && !v.includes(".."),
      "Source path must start with '/' and avoid '..'."
    ),
  destinationPath: safeHrefSchema,
  statusCode: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).default(301),
  isActive: z.boolean().default(true),
});

export const navigationItemInputSchema = z.object({
  id: optionalUuid,
  location: z.enum(["header", "footer_explore", "footer_legal"]),
  label: safePlainText(1, 60, "Menu label"),
  href: safeHrefSchema,
  sortOrder: z.coerce.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const siteSettingsInputSchema = z.object({
  brandName: safePlainText(2, 100, "Business display name"),
  siteName: safePlainText(2, 120, "Site title"),
  propertyType: optionalTrimmed(100),
  languagesLabel: optionalTrimmed(120),
  tagline: optionalTrimmed(240),
  logoMediaId: optionalUuid,
  footerLogoMediaId: optionalUuid,
  faviconMediaId: optionalUuid,
  defaultOgMediaId: optionalUuid,
  globalPhone: optionalTrimmed(40),
  globalWhatsApp: optionalTrimmed(120),
  globalEmail: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid email address."),
  primaryAddress: optionalTrimmed(240),
  defaultLocale: z.enum(["en", "fr"]).default("en"),
  defaultTimezone: z.string().trim().min(2).max(60).default("Pacific/Tahiti"),
  defaultCurrency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter ISO currency code.")
    .transform((v) => v.toUpperCase())
    .default("XPF"),
  dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]).default("DD/MM/YYYY"),
  defaultSeoTitle: optionalTrimmed(120),
  defaultSeoDescription: optionalTrimmed(320),
  defaultCtaLabel: optionalTrimmed(60),
  privacyPolicySummary: optionalTrimmed(2000),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(["super_admin", "property_manager", "content_editor", "operations_viewer"]),
  isActive: z.boolean(),
  canPublish: z.boolean(),
  assignedPropertyIds: z.array(uuidSchema).default([]),
});

export const inviteAdminInputSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  fullName: safePlainText(2, 100, "Full name"),
  role: z.enum(["super_admin", "property_manager", "content_editor", "operations_viewer"]),
  canPublish: z.boolean().default(false),
  assignedPropertyIds: z.array(uuidSchema).default([]),
});
