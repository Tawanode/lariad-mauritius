import { getPublicSiteOrigin } from "../public-url";
import { localizeHref, stripLocalePrefix, type PublicLocale } from "../i18n/config";
import type {
  PublicBrandSettings,
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicRoomSummary,
} from "@/types/domain";

function getStructuredDataOrigin(): string {
  return getPublicSiteOrigin(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    { allowLocalDev: false }
  );
}

/**
 * Permanent, canonical `@id` identifiers shared consistently across EN and FR pages.
 */
export function getCanonicalEntityIds() {
  const origin = getStructuredDataOrigin();
  return {
    origin,
    websiteId: `${origin}/#website`,
    businessId: `${origin}/#business`,
    propertyId: (propertySlug: string) =>
      `${origin}/properties/${encodeURIComponent(propertySlug)}#property`,
    apartmentId: (propertySlug: string, roomSlug: string) =>
      `${origin}/properties/${encodeURIComponent(propertySlug)}/rooms/${encodeURIComponent(roomSlug)}#apartment`,
    webPageId: (canonicalUrl: string) => `${canonicalUrl}#webpage`,
    breadcrumbId: (canonicalUrl: string) => `${canonicalUrl}#breadcrumb`,
  };
}

export interface BreadcrumbItemInput {
  name: string;
  path: string;
}

/**
 * Normalizes a site path into a canonical absolute HTTPS URL without duplicate
 * locale prefixes or inconsistent trailing slashes.
 *
 * - EN home  -> `${origin}/`
 * - FR home  -> `${origin}/fr`
 * - EN path  -> `${origin}/rooms`
 * - FR path  -> `${origin}/fr/rooms`
 */
export function toCanonicalAbsoluteUrl(
  pathOrUrl: string,
  locale?: PublicLocale
): string {
  const trimmed = pathOrUrl.trim();
  const origin = getStructuredDataOrigin();

  if (/^https?:\/\//i.test(trimmed)) {
    const parsed = new URL(trimmed);
    // Leave third-party origins untouched (e.g. Supabase Storage URLs)
    if (parsed.origin !== origin) {
      return parsed.toString();
    }
    const basePath = stripLocalePrefix(parsed.pathname);
    const normalizedPath =
      basePath === "/" ? "/" : basePath.replace(/\/+$/, "");
    const localized = locale
      ? localizeHref(normalizedPath, locale)
      : parsed.pathname === "/"
        ? "/"
        : parsed.pathname.replace(/\/+$/, "");
    return `${origin}${localized}${parsed.search}${parsed.hash}`;
  }

  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const [rawPathAndSearch, hash = ""] = withLeadingSlash.split("#");
  const [rawPath = "/", search = ""] = rawPathAndSearch.split("?");

  const stripped = stripLocalePrefix(rawPath || "/");
  const cleanBase = stripped === "/" ? "/" : stripped.replace(/\/+$/, "");
  const effectiveLocale: PublicLocale =
    locale ?? (rawPath === "/fr" || rawPath.startsWith("/fr/") ? "fr" : "en");
  const localizedPath = localizeHref(cleanBase, effectiveLocale);

  return `${origin}${localizedPath}${search ? `?${search}` : ""}${
    hash ? `#${hash}` : ""
  }`;
}

/**
 * Resolves relative static asset URLs (e.g. `/images/foo.webp`) to absolute
 * HTTPS URLs while leaving absolute URLs (e.g. Supabase Storage) untouched.
 */
export function toAbsoluteAssetUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const origin = getStructuredDataOrigin();
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${origin}${withLeadingSlash}`;
}

/**
 * Builds a schema.org BreadcrumbList node with strictly absolute canonical
 * HTTPS URLs for every ListItem `item` field.
 */
export function buildBreadcrumbListJsonLd(
  items: BreadcrumbItemInput[],
  locale: PublicLocale = "en"
) {
  const ids = getCanonicalEntityIds();
  const last = items[items.length - 1];
  const canonicalUrl = last
    ? toCanonicalAbsoluteUrl(last.path, locale)
    : toCanonicalAbsoluteUrl("/", locale);

  return {
    "@type": "BreadcrumbList" as const,
    "@id": ids.breadcrumbId(canonicalUrl),
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: entry.name,
      item: toCanonicalAbsoluteUrl(entry.path, locale),
    })),
  };
}

/**
 * Builds a standalone BreadcrumbList JSON-LD document including `@context`.
 */
export function buildStandaloneBreadcrumbJsonLd(
  items: BreadcrumbItemInput[],
  locale: PublicLocale = "en"
) {
  return {
    "@context": "https://schema.org" as const,
    ...buildBreadcrumbListJsonLd(items, locale),
  };
}

/**
 * Parses a verified CMS `bedConfiguration` string (e.g. "2 double beds") into
 * schema.org `BedDetails` objects. Returns `[]` when the string cannot be
 * parsed unambiguously — never fabricates bed counts or types.
 */
export function parseBedDetails(
  bedConfiguration: string | null | undefined
): Array<{ "@type": "BedDetails"; numberOfBeds: number; typeOfBed: string }> {
  if (!bedConfiguration) return [];
  const parts = bedConfiguration
    .split(/[,&+]|\band\b|\bet\b/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const results: Array<{
    "@type": "BedDetails";
    numberOfBeds: number;
    typeOfBed: string;
  }> = [];

  for (const part of parts) {
    const match = part.match(/^(\d+)\s+(.+)$/);
    if (!match) continue;
    const count = Number.parseInt(match[1], 10);
    const rawType = match[2].trim();
    if (!Number.isFinite(count) || count <= 0 || !rawType) continue;
    // Normalize trailing plural "s" on simple English phrases when singular isn't obvious
    const typeOfBed =
      count > 1 && /\bbeds$/i.test(rawType)
        ? rawType.replace(/beds$/i, "bed")
        : rawType;
    results.push({
      "@type": "BedDetails",
      numberOfBeds: count,
      typeOfBed,
    });
  }

  return results;
}

/**
 * Extracts unambiguous 24h check-in/check-out times from a published CMS
 * `checkInPolicy` string (e.g. "Check-in from 14:00, check-out until 11:00").
 * Omits either value if not explicitly stated.
 */
export function parseCheckInOutTimes(
  policy: string | null | undefined
): { checkinTime?: string; checkoutTime?: string } {
  if (!policy) return {};
  const result: { checkinTime?: string; checkoutTime?: string } = {};

  const ciMatch = policy.match(
    /(?:check[\s-]?in|arriv[ée]e)[^0-9]{0,20}(\d{1,2})[:h](\d{2})/i
  );
  if (ciMatch) {
    const hh = ciMatch[1].padStart(2, "0");
    const mm = ciMatch[2];
    result.checkinTime = `${hh}:${mm}`;
  }

  const coMatch = policy.match(
    /(?:check[\s-]?out|d[ée]part)[^0-9]{0,20}(\d{1,2})[:h](\d{2})/i
  );
  if (coMatch) {
    const hh = coMatch[1].padStart(2, "0");
    const mm = coMatch[2];
    result.checkoutTime = `${hh}:${mm}`;
  }

  return result;
}

/**
 * Parses verified guest communication languages from CMS `languagesLabel`.
 * Always returns explicit BCP/display names when present; defaults to `[]`.
 */
export function parseAvailableLanguages(
  languagesLabel: string | null | undefined
): string[] {
  if (!languagesLabel) return [];
  const lower = languagesLabel.toLowerCase();
  const langs: string[] = [];
  if (lower.includes("french") || lower.includes("français") || lower.includes("francais")) {
    langs.push("French");
  }
  if (lower.includes("english") || lower.includes("anglais")) {
    langs.push("English");
  }
  if (lower.includes("tahitian") || lower.includes("tahitien") || lower.includes("reo")) {
    langs.push("Tahitian");
  }
  return langs;
}

export function buildWebSiteJsonLd(
  brand: Pick<PublicBrandSettings, "brandName" | "siteName">,
  locale: PublicLocale
) {
  const ids = getCanonicalEntityIds();
  return {
    "@type": "WebSite" as const,
    "@id": ids.websiteId,
    url: toCanonicalAbsoluteUrl("/", "en"),
    name: brand.brandName || brand.siteName,
    alternateName: brand.siteName,
    inLanguage: locale,
    publisher: { "@id": ids.businessId },
  };
}

export function buildWebPageJsonLd(input: {
  type?: "WebPage" | "AboutPage" | "ContactPage" | "ImageGallery";
  name: string;
  description?: string;
  path: string;
  locale: PublicLocale;
  includeBreadcrumbRef?: boolean;
  aboutBusiness?: boolean;
  mainEntityBusiness?: boolean;
  associatedMedia?: Array<{
    "@type": "ImageObject";
    contentUrl: string;
    name?: string;
    description?: string;
  }>;
}) {
  const ids = getCanonicalEntityIds();
  const canonicalUrl = toCanonicalAbsoluteUrl(input.path, input.locale);

  return {
    "@type": input.type ?? "WebPage",
    "@id": ids.webPageId(canonicalUrl),
    url: canonicalUrl,
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    inLanguage: input.locale,
    isPartOf: { "@id": ids.websiteId },
    ...(input.includeBreadcrumbRef
      ? { breadcrumb: { "@id": ids.breadcrumbId(canonicalUrl) } }
      : {}),
    ...(input.aboutBusiness ? { about: { "@id": ids.businessId } } : {}),
    ...(input.mainEntityBusiness
      ? { mainEntity: { "@id": ids.businessId } }
      : {}),
    ...(input.associatedMedia && input.associatedMedia.length > 0
      ? { associatedMedia: input.associatedMedia }
      : {}),
  };
}

export function buildLodgingBusinessJsonLd(
  property: PublicPropertyCard | PublicPropertyDetail | null,
  options: {
    locale: PublicLocale;
    nameFallback?: string;
    description?: string;
    languagesLabel?: string | null;
    isPrimary?: boolean;
    includeRooms?: boolean;
    roomAmenitiesTranslator?: (name: string) => string;
    propertyPath?: string;
  }
) {
  const ids = getCanonicalEntityIds();
  const locale = options.locale;
  const slug = property?.slug ?? "lescale-vanille";
  const entityId =
    options.isPrimary === false ? ids.propertyId(slug) : ids.businessId;
  const url = toCanonicalAbsoluteUrl(
    options.propertyPath ?? (options.isPrimary === false ? `/properties/${slug}` : "/"),
    locale
  );

  const emailContact =
    property && "contacts" in property
      ? property.contacts.find((c) => c.contactType === "email")?.value
      : null;

  const times = parseCheckInOutTimes(
    property && "checkInPolicy" in property ? property.checkInPolicy : null
  );
  const availableLanguages = parseAvailableLanguages(
    options.languagesLabel ?? "English, French"
  );
  const amenities = property?.amenities ?? [];
  const translateAmenity = options.roomAmenitiesTranslator ?? ((s: string) => s);

  const latitude =
    property && "latitude" in property ? property.latitude : null;
  const longitude =
    property && "longitude" in property ? property.longitude : null;

  return {
    "@type": "LodgingBusiness" as const,
    "@id": entityId,
    name:
      property?.legalName ??
      property?.name ??
      options.nameFallback ??
      "L'Escale Vanille - 500m de l'aéroport",
    url,
    ...(options.description || property?.shortDescription || property?.fullDescription
      ? {
          description:
            options.description ??
            property?.shortDescription ??
            property?.fullDescription ??
            undefined,
        }
      : {}),
    address: {
      "@type": "PostalAddress" as const,
      streetAddress: property?.addressLine ?? "2 Aroa Aline",
      addressLocality: property?.city ?? "Faa'a",
      addressRegion: property?.region ?? "Tahiti, French Polynesia",
      postalCode: property?.postalCode ?? "98702",
      addressCountry: property?.countryCode ?? "PF",
    },
    ...(property?.phone ? { telephone: property.phone } : {}),
    ...(emailContact ? { email: emailContact } : {}),
    ...(property?.heroImage
      ? { image: toAbsoluteAssetUrl(property.heroImage.url) }
      : {}),
    ...(latitude !== null && longitude !== null
      ? {
          geo: {
            "@type": "GeoCoordinates" as const,
            latitude,
            longitude,
          },
        }
      : {}),
    ...(times.checkinTime ? { checkinTime: times.checkinTime } : {}),
    ...(times.checkoutTime ? { checkoutTime: times.checkoutTime } : {}),
    ...(property?.googleMapsUrl ? { hasMap: property.googleMapsUrl } : {}),
    ...(availableLanguages.length > 0
      ? { availableLanguage: availableLanguages }
      : {}),
    ...(property?.phone
      ? {
          contactPoint: {
            "@type": "ContactPoint" as const,
            contactType: "reservations",
            telephone: property.phone,
            ...(emailContact ? { email: emailContact } : {}),
            ...(availableLanguages.length > 0
              ? { availableLanguage: availableLanguages }
              : {}),
          },
        }
      : {}),
    ...(amenities.length > 0
      ? {
          amenityFeature: amenities.map((amenity) => ({
            "@type": "LocationFeatureSpecification" as const,
            name: translateAmenity(amenity.name),
            value: true,
          })),
        }
      : {}),
    ...(options.includeRooms && property && property.rooms.length > 0
      ? {
          containsPlace: property.rooms.map((room) => ({
            "@id": ids.apartmentId(property.slug, room.slug),
          })),
        }
      : {}),
  };
}

export function buildApartmentJsonLd(
  room: PublicRoomSummary,
  property: Pick<PublicPropertyCard, "slug" | "name"> & {
    latitude?: number | null;
    longitude?: number | null;
    checkInPolicy?: string | null;
  },
  options: {
    locale: PublicLocale;
    description?: string;
    isPrimaryProperty?: boolean;
    amenityTranslator?: (name: string) => string;
  }
) {
  const ids = getCanonicalEntityIds();
  const locale = options.locale;
  const parentId =
    options.isPrimaryProperty === false
      ? ids.propertyId(property.slug)
      : ids.businessId;
  const bedDetails = parseBedDetails(room.bedConfiguration);
  const translateAmenity = options.amenityTranslator ?? ((s: string) => s);
  const times = parseCheckInOutTimes(property.checkInPolicy);

  return {
    "@type": "Apartment" as const,
    "@id": ids.apartmentId(property.slug, room.slug),
    name: room.name,
    url: toCanonicalAbsoluteUrl(
      `/properties/${property.slug}/rooms/${room.slug}`,
      locale
    ),
    ...(options.description || room.fullDescription || room.shortDescription
      ? {
          description:
            options.description ??
            room.fullDescription ??
            room.shortDescription ??
            undefined,
        }
      : {}),
    ...(room.heroImage
      ? { image: toAbsoluteAssetUrl(room.heroImage.url) }
      : {}),
    occupancy: {
      "@type": "QuantitativeValue" as const,
      maxValue: room.maxGuests,
      unitText: locale === "fr" ? "personnes" : "guests",
    },
    ...(typeof room.bedroomCount === "number" && room.bedroomCount > 0
      ? { numberOfBedrooms: room.bedroomCount }
      : {}),
    ...(typeof room.bathroomCount === "number" && room.bathroomCount > 0
      ? { numberOfBathroomsTotal: room.bathroomCount }
      : {}),
    ...(typeof room.sizeSqm === "number" && room.sizeSqm > 0
      ? {
          floorSize: {
            "@type": "QuantitativeValue" as const,
            value: room.sizeSqm,
            unitCode: "MTK",
          },
        }
      : {}),
    ...(bedDetails.length > 0 ? { bed: bedDetails } : {}),
    ...(times.checkinTime ? { checkinTime: times.checkinTime } : {}),
    ...(times.checkoutTime ? { checkoutTime: times.checkoutTime } : {}),
    ...(property.latitude !== null &&
    property.latitude !== undefined &&
    property.longitude !== null &&
    property.longitude !== undefined
      ? {
          geo: {
            "@type": "GeoCoordinates" as const,
            latitude: property.latitude,
            longitude: property.longitude,
          },
        }
      : {}),
    ...(room.amenities.length > 0
      ? {
          amenityFeature: room.amenities.map((a) => ({
            "@type": "LocationFeatureSpecification" as const,
            name: translateAmenity(a.name),
            value: true,
          })),
        }
      : {}),
    containedInPlace: { "@id": parentId },
  };
}
