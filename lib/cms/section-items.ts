import type {
  CmsCollectionConfig,
  CmsPolicySource,
  CmsRepeatableItem,
  CmsSectionType,
} from "@/types/cms";
import type { PublicPropertyDetail } from "@/types/domain";
import type { CmsRenderData } from "./render-types";
import type { PublicLocale } from "@/lib/i18n/config";

const DEFAULT_WHATSAPP_DIGITS = "68989735576";

export type TextTranslator = (text: string, locale: PublicLocale) => string;

/**
 * Resolves localized text for a repeatable item field.
 *
 * - In `fr` mode, an explicit `frValue` stored on the item always takes precedence
 *   (so newly edited French text never depends on exact English dictionary matching).
 * - Otherwise falls back cleanly to `fallbackTranslate(enValue, "fr")` (when provided)
 *   to preserve all existing French translations.
 */
export function resolveLocalizedItemText(
  enValue: string | undefined | null,
  frValue: string | undefined | null,
  locale: PublicLocale,
  fallbackTranslate?: TextTranslator
): string {
  const en = typeof enValue === "string" ? enValue : "";
  if (locale === "fr") {
    const fr = typeof frValue === "string" ? frValue.trim() : "";
    if (fr) return fr;
    return fallbackTranslate ? fallbackTranslate(en, "fr") : en;
  }
  return en;
}

/**
 * Resolves localized body paragraphs for `editorial_split`.
 * In `fr` mode, uses each explicit `bodyFr[i]` when non-empty and falls back
 * per-paragraph to `fallbackTranslate(enBody[i], "fr")`.
 */
export function resolveLocalizedBody(
  enBody: unknown,
  frBody: unknown,
  locale: PublicLocale,
  fallbackTranslate?: TextTranslator
): string[] {
  const enArr = Array.isArray(enBody)
    ? enBody.map((p) => String(p ?? "")).filter(Boolean)
    : [];
  if (locale !== "fr") return enArr;

  const frArr = Array.isArray(frBody)
    ? frBody.map((p) => String(p ?? ""))
    : [];
  const len = Math.max(enArr.length, frArr.filter(Boolean).length);
  const resolved: string[] = [];
  for (let i = 0; i < len; i += 1) {
    const frVal = (frArr[i] ?? "").trim();
    if (frVal) {
      resolved.push(frVal);
    } else if (enArr[i]) {
      resolved.push(fallbackTranslate ? fallbackTranslate(enArr[i], "fr") : enArr[i]);
    }
  }
  return resolved;
}

/**
 * Determines whether a `policies_grid` section is synced to authoritative
 * `property_policies` records (`"property"`) or using an explicit page-level
 * override (`"override"`).
 */
export function resolvePolicySource(
  content: Record<string, unknown> | undefined
): CmsPolicySource {
  if (!content) return "property";
  if (content.policySource === "property") return "property";
  if (content.policySource === "override") return "override";
  if (Array.isArray(content.items)) return "override";
  return "property";
}

const POLICY_ICON_MAP: Record<string, string> = {
  clock: "Clock",
  "cigarette-off": "CigaretteOff",
  "paw-print": "PawPrint",
  "shield-check": "ShieldCheck",
  car: "Car",
  languages: "Languages",
};

function normalizePolicyIcon(iconKey: string | null | undefined): string {
  if (!iconKey) return "FileText";
  return POLICY_ICON_MAP[iconKey.toLowerCase()] ?? iconKey;
}

/**
 * Builds editable `CmsRepeatableItem[]` from authoritative `property_policies`
 * records, preserving exact existing EN wording and existing FR translations.
 */
export function buildDefaultPolicyItems(
  primaryProperty: PublicPropertyDetail | null | undefined,
  fallbackTranslate?: TextTranslator
): CmsRepeatableItem[] {
  const policies = primaryProperty?.policies ?? [];
  return policies.map((pol) => ({
    id: pol.id,
    icon: normalizePolicyIcon(pol.iconKey),
    title: pol.title,
    titleFr: fallbackTranslate ? fallbackTranslate(pol.title, "fr") : undefined,
    description: pol.description,
    descriptionFr: fallbackTranslate ? fallbackTranslate(pol.description, "fr") : undefined,
    isVisible: true,
  }));
}

/**
 * Builds editable `CmsRepeatableItem[]` for `contact_info` from central
 * property contact details when a legacy section has no explicit `items` array.
 */
export function buildDefaultContactInfoItems(
  primaryProperty: PublicPropertyDetail | null | undefined
): CmsRepeatableItem[] {
  const phone = primaryProperty?.phone ?? "+689 89 73 55 76";
  const digits = primaryProperty?.phoneDigits ?? DEFAULT_WHATSAPP_DIGITS;
  const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hello, I have an enquiry for L'Escale Vanille."
  )}`;
  const address = `${primaryProperty?.addressLine ?? "2 Aroa Aline"}, ${primaryProperty?.city ?? "Fa'a'ā"}, ${primaryProperty?.region ?? "Tahiti"}`;

  return [
    {
      id: "contact-whatsapp",
      icon: "MessageCircle",
      title: "WhatsApp",
      titleFr: "WhatsApp",
      description: "Fastest reply in English or French.",
      descriptionFr: "Réponse rapide en français ou en anglais.",
      linkLabel: `Message ${phone}`,
      linkLabelFr: `Écrire sur WhatsApp : ${phone}`,
      linkHref: waUrl,
      isVisible: true,
    },
    {
      id: "contact-phone",
      icon: "Phone",
      title: "Telephone",
      titleFr: "Téléphone",
      description: "Speak directly with our team.",
      descriptionFr: "Appelez directement notre équipe.",
      linkLabel: phone,
      linkLabelFr: phone,
      linkHref: `tel:${phone.replace(/\s+/g, "")}`,
      isVisible: true,
    },
    {
      id: "contact-address",
      icon: "MapPin",
      title: "Address",
      titleFr: "Adresse",
      description: address,
      descriptionFr: address,
      isVisible: true,
    },
  ];
}

/**
 * Parses raw `section.content.items` into normalized `CmsRepeatableItem[]` when
 * explicitly defined. Returns `null` ONLY when `content.items` is `undefined`
 * (legacy uninitialized section). An explicitly empty array `[]` returns `[]`
 * so intentionally emptied collections stay empty!
 */
export function getExplicitSectionItems(
  content: Record<string, unknown> | undefined
): CmsRepeatableItem[] | null {
  if (!content || !Array.isArray(content.items)) {
    return null;
  }
  return (content.items as Array<Record<string, unknown>>).map((raw, idx) => ({
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id : `item-${idx + 1}`,
    icon: typeof raw.icon === "string" ? raw.icon : undefined,
    label: typeof raw.label === "string" ? raw.label : undefined,
    labelFr: typeof raw.labelFr === "string" ? raw.labelFr : undefined,
    title: typeof raw.title === "string" ? raw.title : undefined,
    titleFr: typeof raw.titleFr === "string" ? raw.titleFr : undefined,
    description: typeof raw.description === "string" ? raw.description : undefined,
    descriptionFr: typeof raw.descriptionFr === "string" ? raw.descriptionFr : undefined,
    mediaAssetId: typeof raw.mediaAssetId === "string" ? raw.mediaAssetId : undefined,
    imageAlt: typeof raw.imageAlt === "string" ? raw.imageAlt : undefined,
    imageAltFr: typeof raw.imageAltFr === "string" ? raw.imageAltFr : undefined,
    linkLabel: typeof raw.linkLabel === "string" ? raw.linkLabel : undefined,
    linkLabelFr: typeof raw.linkLabelFr === "string" ? raw.linkLabelFr : undefined,
    linkHref: typeof raw.linkHref === "string" ? raw.linkHref : undefined,
    isVisible: raw.isVisible === false ? false : true,
    translationLocked: raw.translationLocked === true,
  }));
}

/**
 * Resolves the effective repeatable items for a section:
 * - For `policies_grid`, honors explicit `policySource`:
 *   - `"property"` reads live from authoritative `primaryProperty.policies`
 *     (single source of truth; no silent divergence).
 *   - `"override"` honors `content.items` strictly (including intentional `[]`).
 * - For other sections, honors explicit `content.items` (including `[]`) and
 *   only falls back to legacy defaults for `contact_info` when `items` is `undefined`.
 * - Filters out hidden items (`isVisible === false`) when `includeHidden` is false.
 */
export function resolveSectionRepeatableItems(
  sectionType: CmsSectionType,
  content: Record<string, unknown> | undefined,
  primaryProperty: PublicPropertyDetail | null | undefined,
  options: { includeHidden?: boolean; fallbackTranslate?: TextTranslator } = {}
): { items: CmsRepeatableItem[]; isFallbackInitialized: boolean } {
  if (sectionType === "policies_grid") {
    const policySource = resolvePolicySource(content);
    if (policySource === "property") {
      const synced = buildDefaultPolicyItems(primaryProperty, options.fallbackTranslate);
      return {
        items: options.includeHidden
          ? synced
          : synced.filter((it) => it.isVisible !== false),
        isFallbackInitialized: true,
      };
    }
    const explicit = getExplicitSectionItems(content) ?? [];
    return {
      items: options.includeHidden
        ? explicit
        : explicit.filter((it) => it.isVisible !== false),
      isFallbackInitialized: false,
    };
  }

  const explicit = getExplicitSectionItems(content);
  let all: CmsRepeatableItem[];
  let isFallbackInitialized = false;

  if (explicit !== null) {
    all = explicit;
  } else if (sectionType === "contact_info") {
    all = buildDefaultContactInfoItems(primaryProperty);
    isFallbackInitialized = true;
  } else {
    all = [];
  }

  return {
    items: options.includeHidden ? all : all.filter((it) => it.isVisible !== false),
    isFallbackInitialized,
  };
}

/**
 * Parses `section.content.collectionConfig` safely.
 */
export function parseCollectionConfig(
  content: Record<string, unknown> | undefined
): CmsCollectionConfig | null {
  const raw = content?.collectionConfig;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const mode = obj.mode === "curated" ? "curated" : "auto";
  const itemIds = Array.isArray(obj.itemIds)
    ? obj.itemIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];
  const hiddenIds = Array.isArray(obj.hiddenIds)
    ? obj.hiddenIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];
  return { mode, itemIds, hiddenIds };
}

/**
 * Resolves a database-backed collection (`properties`, `rooms`, `amenities`,
 * `gallery`, `experiences`, `reviews`, `faqs`) against an optional section
 * `collectionConfig`:
 *
 * - `mode === "auto"` (or no config): returns all authoritative records in
 *   default order (optionally capped by `maxItems`).
 * - `mode === "curated"`: returns ONLY the records whose `id` is in `itemIds`,
 *   in that exact order, excluding `hiddenIds` (unless `includeHidden` is true).
 *   If `itemIds` is `[]`, returns `[]` (intentionally empty — never silently
 *   falls back to all records!).
 */
export function resolveCollectionRecords<T extends { id: string }>(
  records: readonly T[],
  content: Record<string, unknown> | undefined,
  options: { maxItems?: number; includeHidden?: boolean } = {}
): {
  items: T[];
  mode: "auto" | "curated";
  hiddenSet: Set<string>;
} {
  const config = parseCollectionConfig(content);
  const hiddenSet = new Set<string>(config?.hiddenIds ?? []);

  if (!config || config.mode === "auto") {
    const filtered = options.includeHidden
      ? [...records]
      : records.filter((r) => !hiddenSet.has(r.id));
    const capped =
      typeof options.maxItems === "number" && options.maxItems > 0
        ? filtered.slice(0, options.maxItems)
        : filtered;
    return { items: capped, mode: "auto", hiddenSet };
  }

  const byId = new Map<string, T>();
  for (const r of records) {
    byId.set(r.id, r);
  }

  const ordered: T[] = [];
  const seen = new Set<string>();
  for (const id of config.itemIds) {
    if (seen.has(id)) continue;
    const match = byId.get(id);
    if (!match) continue;
    seen.add(id);
    if (!options.includeHidden && hiddenSet.has(id)) continue;
    ordered.push(match);
  }

  return { items: ordered, mode: "curated", hiddenSet };
}

export interface CollectionModuleMeta {
  label: string;
  singular: string;
  manageHref: string;
  manageLabel: string;
}

export const DB_COLLECTION_META: Partial<Record<CmsSectionType, CollectionModuleMeta>> = {
  property_grid: {
    label: "Properties",
    singular: "Property",
    manageHref: "/admin/properties",
    manageLabel: "Manage Properties",
  },
  room_showcase: {
    label: "Apartments",
    singular: "Apartment",
    manageHref: "/admin/rooms",
    manageLabel: "Manage Rooms",
  },
  room_listing: {
    label: "Apartments",
    singular: "Apartment",
    manageHref: "/admin/rooms",
    manageLabel: "Manage Rooms",
  },
  amenities_grid: {
    label: "Amenities",
    singular: "Amenity",
    manageHref: "/admin/amenities",
    manageLabel: "Manage Amenities",
  },
  gallery_preview: {
    label: "Gallery Photos",
    singular: "Photo",
    manageHref: "/admin/gallery",
    manageLabel: "Manage Gallery",
  },
  gallery_filterable: {
    label: "Gallery Photos",
    singular: "Photo",
    manageHref: "/admin/gallery",
    manageLabel: "Manage Gallery",
  },
  experiences_grid: {
    label: "Experiences",
    singular: "Experience",
    manageHref: "/admin/experiences",
    manageLabel: "Manage Experiences",
  },
  reviews_grid: {
    label: "Guest Reviews",
    singular: "Review",
    manageHref: "/admin/reviews",
    manageLabel: "Manage Reviews",
  },
  faq_accordion: {
    label: "FAQs",
    singular: "FAQ",
    manageHref: "/admin/faqs",
    manageLabel: "Manage FAQs",
  },
};

export interface CollectionOptionSummary {
  id: string;
  title: string;
  subtitle?: string;
}

/**
 * Extracts the authoritative database records available for a given DB-backed
 * section type from `CmsRenderData`, used by `CollectionItemsEditor`.
 */
export function getAvailableCollectionOptions(
  sectionType: CmsSectionType,
  content: Record<string, unknown> | undefined,
  data: CmsRenderData
): CollectionOptionSummary[] {
  const primaryProp = data.activeProperty ?? data.primaryProperty;
  const activeRoom = data.activeRoom ?? null;

  switch (sectionType) {
    case "property_grid":
      return data.properties.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: [p.city, p.region].filter(Boolean).join(", ") || p.slug,
      }));
    case "room_showcase":
    case "room_listing":
      return (primaryProp?.rooms ?? []).map((r) => ({
        id: r.id,
        title: r.name,
        subtitle: r.bedConfiguration ?? `Up to ${r.maxGuests} guests`,
      }));
    case "amenities_grid": {
      const list = activeRoom?.amenities?.length
        ? activeRoom.amenities
        : primaryProp?.amenities ?? [];
      return list.map((a) => ({
        id: a.id,
        title: a.name,
        subtitle: `${a.category} · ${a.scope}`,
      }));
    }
    case "gallery_preview":
    case "gallery_filterable":
      return data.gallery.items.map((g) => ({
        id: g.id,
        title: g.caption || g.alt || "Gallery photo",
        subtitle: g.categoryName,
      }));
    case "experiences_grid":
      return data.experiences.map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: e.distanceLabel || e.category || undefined,
      }));
    case "reviews_grid":
      return data.reviews.map((r) => ({
        id: r.id,
        title: r.title || r.author || "Guest Review",
        subtitle: r.source,
      }));
    case "faq_accordion": {
      const scope = typeof content?.faqScope === "string" ? content.faqScope : "home";
      const scoped =
        scope === "all"
          ? data.faqs
          : data.faqs.filter((f) => f.pageScope === scope || f.pageScope === "all");
      const list = scoped.length > 0 ? scoped : data.faqs;
      return list.map((f) => ({
        id: f.id,
        title: f.question,
        subtitle: f.pageScope,
      }));
    }
    default:
      return [];
  }
}
