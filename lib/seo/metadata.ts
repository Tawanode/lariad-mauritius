import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";

interface BuildPageMetadataInput {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
}

/**
 * Environment-based metadata builder supporting dynamic public routes in Phase 2+.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const siteUrl = getSiteUrl();
  const ogImageUrl = input.ogImage
    ? new URL(input.ogImage, siteUrl).toString()
    : undefined;

  return {
    title: {
      absolute: input.title,
    },
    description: input.description,
    alternates: {
      canonical: input.canonicalPath,
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: input.title,
      description: input.description,
      siteName: "L'Escale Vanille - 500m de l'aéroport",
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
