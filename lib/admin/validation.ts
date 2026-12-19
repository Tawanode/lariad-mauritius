import { z } from "zod";

export const MAX_MEDIA_FILE_BYTES = 8 * 1024 * 1024; // 8 MB — matches Storage bucket limit

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function sanitizeFilename(name: string): string {
  const dotIdx = name.lastIndexOf(".");
  const base = dotIdx > 0 ? name.slice(0, dotIdx) : name;
  const ext = dotIdx > 0 ? name.slice(dotIdx + 1).toLowerCase() : "webp";
  const cleanBase = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const safeExt = /^(jpg|jpeg|png|webp|avif)$/.test(ext) ? ext : "webp";
  return `${cleanBase || "image"}.${safeExt}`;
}

/**
 * Inspects leading magic bytes so uploaded files cannot spoof MIME types.
 * Pure Web API implementation — fully Cloudflare Workers compatible.
 */
export function detectImageMimeFromBytes(
  bytes: Uint8Array
): AllowedImageMimeType | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // AVIF: ISO BMFF box `ftyp` with brand `avif` or `avis`
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(
      bytes[8] ?? 0,
      bytes[9] ?? 0,
      bytes[10] ?? 0,
      bytes[11] ?? 0
    );
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }

  return null;
}

export const uuidSchema = z.string().uuid("Invalid identifier.");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(80, "Slug must be 80 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and single hyphens only."
  );

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

export const safeHttpsMapsUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== "https:") return false;
      const host = parsed.hostname.toLowerCase();
      return (
        host === "maps.google.com" ||
        host === "www.google.com" ||
        host === "google.com" ||
        host === "goo.gl" ||
        host === "maps.app.goo.gl"
      );
    } catch {
      return false;
    }
  }, "Enter a valid HTTPS Google Maps URL.");

export const canonicalPathSchema = z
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

const optionalUuidSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => !v || z.string().uuid().safeParse(v).success, "Invalid media reference.");

export const optionalLatitudeSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine(
    (v) => v === null || (Number.isFinite(v) && v >= -90 && v <= 90),
    "Latitude must be between -90 and 90."
  );

export const optionalLongitudeSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine(
    (v) => v === null || (Number.isFinite(v) && v >= -180 && v <= 180),
    "Longitude must be between -180 and 180."
  );

export const propertyContactInputSchema = z
  .object({
    contactType: z.enum(["phone", "whatsapp", "email", "directions", "emergency"]),
    label: z.string().trim().min(1, "Label is required.").max(80),
    value: z.string().trim().min(1, "Contact value is required.").max(250),
    isPublic: z.boolean().default(true),
    isPrimary: z.boolean().default(false),
    sortOrder: z.number().int().min(0).default(0),
  })
  .superRefine((item, ctx) => {
    if (item.contactType === "email") {
      if (!z.string().email().safeParse(item.value).success) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a valid email address.",
        });
      }
    } else if (item.contactType === "phone" || item.contactType === "emergency") {
      const digits = item.value.replace(/\D/g, "");
      if (digits.length < 6 || digits.length > 15) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a valid telephone number (6–15 digits).",
        });
      }
    } else if (item.contactType === "whatsapp") {
      const isWaUrl = /^https:\/\/wa\.me\/\d{6,15}$/.test(item.value);
      const digits = item.value.replace(/\D/g, "");
      if (!isWaUrl && (digits.length < 6 || digits.length > 15)) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a valid WhatsApp number or https://wa.me/ link.",
        });
      }
    }
  });

export const propertyPolicyInputSchema = z.object({
  categoryKey: z
    .enum([
      "check_in",
      "check_out",
      "smoking",
      "pets",
      "guests",
      "house_rules",
      "other",
    ])
    .default("house_rules"),
  title: z.string().trim().min(1, "Policy title is required.").max(120),
  description: z.string().trim().min(1, "Policy description is required.").max(1200),
  iconKey: optionalTrimmed(40),
  sortOrder: z.number().int().min(0).default(0),
  status: z.enum(["published", "archived"]).default("published"),
});

export const galleryItemInputSchema = z.object({
  mediaAssetId: uuidSchema,
  galleryCategoryId: optionalUuidSchema,
  caption: optionalTrimmed(240),
  altText: z.string().trim().max(240).default(""),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const seoInputSchema = z.object({
  title: optionalTrimmed(120),
  description: optionalTrimmed(320),
  canonicalPath: canonicalPathSchema,
  ogMediaId: optionalUuidSchema,
  noindex: z.boolean().default(false),
});

export const propertyDraftSchema = z.object({
  name: z.string().trim().min(2, "Property name is required.").max(120),
  legalName: optionalTrimmed(160),
  licenceNumber: optionalTrimmed(80),
  propertyClassification: optionalTrimmed(80),
  slug: slugSchema,
  isPrimary: z.boolean().default(false),
  timezone: z.string().trim().min(2).max(60).default("Pacific/Tahiti"),
  currency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter ISO currency code.")
    .transform((v) => v.toUpperCase())
    .default("XPF"),
  defaultLocale: z.enum(["en", "fr"]).default("en"),
  languages: z.array(z.enum(["en", "fr"])).min(1).default(["en", "fr"]),
  shortDescription: optionalTrimmed(400),
  fullDescription: optionalTrimmed(4000),
  addressLine: optionalTrimmed(240),
  island: optionalTrimmed(80),
  city: optionalTrimmed(80),
  region: optionalTrimmed(80),
  postalCode: optionalTrimmed(24),
  countryCode: z
    .string()
    .trim()
    .length(2, "Use a 2-letter ISO country code.")
    .transform((v) => v.toUpperCase())
    .default("PF"),
  latitude: optionalLatitudeSchema,
  longitude: optionalLongitudeSchema,
  googleMapsUrl: safeHttpsMapsUrlSchema,
  googleMapsEmbedUrl: safeHttpsMapsUrlSchema,
  checkInPolicy: optionalTrimmed(240),
  checkOutPolicy: optionalTrimmed(240),
  heroMediaId: optionalUuidSchema,
  ogMediaId: optionalUuidSchema,
  contacts: z.array(propertyContactInputSchema).default([]),
  policies: z.array(propertyPolicyInputSchema).default([]),
  amenityIds: z.array(uuidSchema).default([]),
  experienceIds: z.array(uuidSchema).default([]),
  gallery: z.array(galleryItemInputSchema).default([]),
  seo: seoInputSchema.default({
    title: null,
    description: null,
    canonicalPath: null,
    ogMediaId: null,
    noindex: false,
  }),
});

export type PropertyDraftInput = z.infer<typeof propertyDraftSchema>;

export const createPropertySchema = propertyDraftSchema;

export const roomDraftSchema = z
  .object({
    propertyId: uuidSchema,
    name: z.string().trim().min(2, "Accommodation name is required.").max(120),
    slug: slugSchema,
    categoryLabel: optionalTrimmed(80),
    shortDescription: optionalTrimmed(400),
    fullDescription: optionalTrimmed(4000),
    maxGuests: z.coerce
      .number()
      .int()
      .min(1, "Maximum guests must be at least 1.")
      .max(30),
    maxAdults: z
      .union([z.coerce.number().int().min(1).max(30), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
    maxChildren: z
      .union([z.coerce.number().int().min(0).max(20), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
    bedroomCount: z
      .union([z.coerce.number().int().min(0).max(20), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
    bathroomCount: z
      .union([z.coerce.number().min(0).max(20), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
    bedConfiguration: optionalTrimmed(160),
    sizeSqm: z
      .union([z.coerce.number().positive().max(5000), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v))),
    sortOrder: z.coerce.number().int().min(0).default(0),
    heroMediaId: optionalUuidSchema,
    amenityIds: z.array(uuidSchema).default([]),
    gallery: z.array(galleryItemInputSchema).default([]),
    seo: seoInputSchema.default({
      title: null,
      description: null,
      canonicalPath: null,
      ogMediaId: null,
      noindex: false,
    }),
  })
  .superRefine((val, ctx) => {
    if (val.maxAdults !== null && val.maxAdults > val.maxGuests) {
      ctx.addIssue({
        code: "custom",
        path: ["maxAdults"],
        message: "Maximum adults cannot exceed maximum guests.",
      });
    }
    if (val.maxChildren !== null && val.maxChildren > val.maxGuests) {
      ctx.addIssue({
        code: "custom",
        path: ["maxChildren"],
        message: "Maximum children cannot exceed maximum guests.",
      });
    }
  });

export type RoomDraftInput = z.infer<typeof roomDraftSchema>;

export const bookableUnitSchema = z.object({
  propertyId: uuidSchema,
  roomCategoryId: uuidSchema,
  unitCode: z
    .string()
    .trim()
    .min(1, "Unit code is required.")
    .max(40, "Unit code must be 40 characters or fewer.")
    .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "Use letters, numbers, hyphens, or underscores."),
  unitName: z.string().trim().min(2, "Unit name is required.").max(100),
  internalNotes: optionalTrimmed(1000),
  isActive: z.boolean().default(true),
});

export type BookableUnitInput = z.infer<typeof bookableUnitSchema>;

export const mediaMetadataSchema = z.object({
  altText: z.string().trim().max(240, "Alt text must be 240 characters or fewer.").default(""),
  caption: optionalTrimmed(240),
  focalPoint: z
    .object({
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
    })
    .nullable()
    .optional(),
});

export type MediaMetadataInput = z.infer<typeof mediaMetadataSchema>;
