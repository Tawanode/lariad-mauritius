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
 * Environment-based bilingual metadata builder with canonical, hreflang
 * (`en`, `fr`, `x-default`), and localized OpenGraph locale annotations.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const siteUrl = getSiteUrl();
  const locale: PublicLocale = input.locale ?? "en";
  const alternates = buildAlternatePaths(input.canonicalPath);
  const resolvedCanonical = locale === "fr" ? alternates.fr : alternates.en;

  const ogImageUrl = input.ogImage
    ? new URL(input.ogImage, siteUrl).toString()
    : undefined;

  return {
    title: {
      absolute: input.title,
    },
    description: input.description,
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
      title: input.title,
      description: input.description,
      siteName: "L'Escale Vanille - 500m de l'aéroport",
      locale: locale === "fr" ? "fr_PF" : "en_US",
      alternateLocale: [locale === "fr" ? "en_US" : "fr_PF"],
      type: "website",
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                alt: input.ogImageAlt ?? input.title,
              },
            ],
          }
        : {}),
    },
  };
}
