import { getPublicSiteOrigin } from "../public-url";
import { localizeHref, stripLocalePrefix, type PublicLocale } from "../i18n/config";

function getStructuredDataOrigin(): string {
  return getPublicSiteOrigin(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    { allowLocalDev: false }
  );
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
  return {
    "@type": "BreadcrumbList" as const,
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
