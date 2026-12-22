import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";
import { buildAlternatePaths, type PublicLocale } from "@/lib/i18n/config";

interface BuildPageMetadataInput {
  title: string;
  description: string;
  canonicalPath: string;
  locale?: PublicLocale;
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
}

/**
 * Builds a concise SEO title without duplicating the brand name.
 */
export function formatSeoTitle(
  primary: string,
  brand = "L'Escale Vanille",
  maxLength = 60
): string {
  const cleanPrimary = primary.trim();
  const cleanBrand = brand.trim();
  if (!cleanPrimary) return cleanBrand;
  if (cleanPrimary.toLowerCase().includes(cleanBrand.toLowerCase())) {
    return cleanPrimary.length <= maxLength ? cleanPrimary : cleanPrimary;
  }
  const combined = `${cleanPrimary} | ${cleanBrand}`;
  return combined.length <= maxLength ? combined : cleanPrimary;
}

/**
 * Ensures long fallback descriptions stay within ~160 chars at a word boundary.
 */
export function normalizeMetaDescription(
  text: string,
  maxLength = 160
): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const base = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[,;:\s–—-]+$/, "")}.`;
}

/**
 * Environment-based bilingual metadata builder with canonical, hreflang
 * (`en`, `fr`, `x-default`), and localized OpenGraph locale annotations.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const siteUrl = getSiteUrl();
  const locale: PublicLocale = input.locale ?? "en";
  const alternates = buildAlternatePaths(input.canonicalPath);
  const resolvedCanonical = locale === "fr" ? alternates.fr : alternates.en;
  const resolvedDescription = normalizeMetaDescription(input.description, 160);

  const ogImageUrl = input.ogImage
    ? new URL(input.ogImage, siteUrl).toString()
    : undefined;

  return {
    title: {
      absolute: input.title.trim(),
    },
    description: resolvedDescription,
    alternates: {
      canonical: resolvedCanonical,
      languages: {
        en: alternates.en,
        fr: alternates.fr,
        "x-default": alternates.en,
      },
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: input.title.trim(),
      description: resolvedDescription,
      siteName: "L'Escale Vanille - 500m de l'aéroport",
      locale: locale === "fr" ? "fr_PF" : "en_US",
      alternateLocale: [locale === "fr" ? "en_US" : "fr_PF"],
      type: "website",
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                alt: input.ogImageAlt ?? input.title.trim(),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImageUrl ? "summary_large_image" : "summary",
      title: input.title.trim(),
      description: resolvedDescription,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                alt: input.ogImageAlt ?? input.title.trim(),
              },
            ],
          }
        : {}),
    },
  };
}
