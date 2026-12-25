import type { Metadata } from "next";
import {
  getPrimaryPublishedProperty,
  getPublishedBrandSettings,
  getPublishedPropertyBySlug,
} from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildLodgingBusinessJsonLd,
  buildWebPageJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("home", "fr");
  return buildPageMetadata({
    locale: "fr",
    title:
      cms?.seo?.title && cms.locale === "fr"
        ? cms.seo.title
        : "L'Escale Vanille | Appartements près de l'aéroport de Tahiti",
    description:
      cms?.seo?.description && cms.locale === "fr"
        ? cms.seo.description
        : "Séjournez à L'Escale Vanille à Fa'a'ā, Tahiti. Appartements indépendants Vanira Iti et Vanira Nui avec salle de bain privative, à 500 mètres de l'aéroport international de Tahiti-Faa'a.",
    canonicalPath: "/fr",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    ogImageAlt: translateText(
      cms?.seo?.ogImageAlt ??
        "L'Escale Vanille - Appartements indépendants à Fa'a'ā, Tahiti",
      "fr"
    ),
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchHomePage() {
  const [cms, primaryProperty, brand] = await Promise.all([
    getPublishedCmsPageBySlug("home", "fr"),
    getPrimaryPublishedProperty(),
    getPublishedBrandSettings(),
  ]);
  if (!cms) return null;
  const fullProperty = primaryProperty
    ? await getPublishedPropertyBySlug(primaryProperty.slug)
    : null;

  const frDesc =
    cms.seo?.description && cms.locale === "fr"
      ? cms.seo.description
      : "Séjournez à L'Escale Vanille à Fa'a'ā, Tahiti. Appartements indépendants Vanira Iti et Vanira Nui avec salle de bain privative, à 500 mètres de l'aéroport international de Tahiti-Faa'a.";

  const homeStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebSiteJsonLd(brand),
      buildWebPageJsonLd({
        type: "WebPage",
        name:
          cms.seo?.title && cms.locale === "fr"
            ? cms.seo.title
            : "L'Escale Vanille | Appartements près de l'aéroport de Tahiti",
        description: frDesc,
        path: "/",
        locale: "fr",
        aboutBusiness: true,
      }),
      buildLodgingBusinessJsonLd(fullProperty ?? primaryProperty, {
        locale: "fr",
        nameFallback: brand.siteName,
        description: frDesc,
        languagesLabel: brand.languagesLabel,
        isPrimary: true,
        includeRooms: true,
        roomAmenitiesTranslator: (name) => translateText(name, "fr"),
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }}
      />
      <CmsPublicPageRenderer
        data={{ ...cms, locale: "fr", bookingComReview: brand.bookingComReview }}
      />
    </>
  );
}
