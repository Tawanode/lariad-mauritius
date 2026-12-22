export type PublicLocale = "en" | "fr";

export const DEFAULT_LOCALE: PublicLocale = "en";
export const SUPPORTED_LOCALES: readonly PublicLocale[] = ["en", "fr"] as const;
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";
export const LOCALE_HEADER_NAME = "x-locale";

export function isPublicLocale(value: unknown): value is PublicLocale {
  return value === "en" || value === "fr";
}

export function normalizePublicLocale(value: string | null | undefined): PublicLocale {
  if (!value) return DEFAULT_LOCALE;
  const lower = value.trim().toLowerCase();
  if (lower === "fr" || lower.startsWith("fr-")) return "fr";
  return "en";
}

/**
 * Determines the active locale from a URL pathname.
 * French pages live under `/fr` or `/fr/...`; all other public paths are English.
 */
export function getLocaleFromPathname(pathname: string | null | undefined): PublicLocale {
  if (!pathname) return DEFAULT_LOCALE;
  if (pathname === "/fr" || pathname.startsWith("/fr/")) return "fr";
  return "en";
}

/**
 * Strips a leading `/fr` prefix from a pathname so callers can resolve the
 * base English route cleanly (always returning a leading-slash path).
 */
export function stripLocalePrefix(pathname: string | null | undefined): string {
  if (!pathname || pathname === "/") return "/";
  const clean = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (clean === "/fr" || clean === "/fr/") return "/";
  if (clean.startsWith("/fr/")) {
    const rest = clean.slice(3);
    return rest.startsWith("/") ? rest : `/${rest}`;
  }
  return clean;
}

/**
 * Prefixes an internal public href with `/fr` when locale is `"fr"`.
 * Leaves external URLs, anchors, `tel:`, `mailto:`, `/admin`, `/api`, and
 * already-localized `/fr` paths untouched.
 */
export function localizeHref(href: string, locale: PublicLocale): string {
  if (!href) return locale === "fr" ? "/fr" : "/";
  const trimmed = href.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }

  // Separate path, query, and hash cleanly
  const hashIdx = trimmed.indexOf("#");
  const withoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed;
  const hash = hashIdx >= 0 ? trimmed.slice(hashIdx) : "";

  const qIdx = withoutHash.indexOf("?");
  const rawPath = qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash;
  const query = qIdx >= 0 ? withoutHash.slice(qIdx) : "";

  const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  if (
    path.startsWith("/admin") ||
    path.startsWith("/api/") ||
    path.startsWith("/_next/") ||
    path.startsWith("/images/")
  ) {
    return trimmed;
  }

  const basePath = stripLocalePrefix(path);
  if (locale === "en") {
    return `${basePath}${query}${hash}`;
  }
  const frPath = basePath === "/" ? "/fr" : `/fr${basePath}`;
  return `${frPath}${query}${hash}`;
}

/**
 * Returns the paired canonical paths for `hreflang` (`en`, `fr`, `x-default`).
 */
export function buildAlternatePaths(pathname: string): {
  en: string;
  fr: string;
} {
  const basePath = stripLocalePrefix(pathname);
  return {
    en: basePath,
    fr: basePath === "/" ? "/fr" : `/fr${basePath}`,
  };
}
