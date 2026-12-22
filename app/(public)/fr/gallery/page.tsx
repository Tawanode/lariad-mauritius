import type { Metadata } from "next";
import { getPublishedGalleryData } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
  toAbsoluteAssetUrl,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("gallery", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Galerie photos | L'Escale Vanille, Fa'a'ā, Tahiti",
    description:
      "Parcourez les photos de L'Escale Vanille à Fa'a'ā, Tahiti : Vanira Iti, Vanira Nui, le jardin tropical et les alentours.",
    canonicalPath: "/fr/gallery",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchGalleryPage() {
  const [cms, { items }] = await Promise.all([
    getPublishedCmsPageBySlug("gallery", "fr"),
    getPublishedGalleryData(),
  ]);
  if (!cms) return null;

  const frDesc =
    "Parcourez les photos de L'Escale Vanille à Fa'a'ā, Tahiti : Vanira Iti, Vanira Nui, le jardin tropical et les alentours.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Galerie", path: "/gallery" },
        ],
        "fr"
      ),
      buildWebPageJsonLd({
        type: "ImageGallery",
        name: "Galerie photos | L'Escale Vanille, Fa'a'ā, Tahiti",
        description: frDesc,
        path: "/gallery",
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
        associatedMedia: items.map((item) => ({
          "@type": "ImageObject",
          contentUrl: toAbsoluteAssetUrl(item.src),
          name: translateText(item.caption, "fr"),
          description: translateText(item.alt, "fr"),
        })),
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />
    </>
  );
}
