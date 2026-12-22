import type { Metadata } from "next";
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildLodgingBusinessJsonLd,
  buildWebPageJsonLd,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("about", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "À propos de L'Escale Vanille à Fa'a'ā, Tahiti",
    description:
      "Rencontrez Francky et Tevahine, vos hôtes à L'Escale Vanille à Fa'a'ā, Tahiti, à seulement 500 mètres de l'aéroport international.",
    canonicalPath: "/fr/about",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchAboutPage() {
  const [cms, primaryProperty] = await Promise.all([
    getPublishedCmsPageBySlug("about", "fr"),
    getPrimaryPublishedProperty(),
  ]);
  if (!cms) return null;

  const frDesc =
    "Rencontrez Francky et Tevahine, vos hôtes à L'Escale Vanille à Fa'a'ā, Tahiti, à seulement 500 mètres de l'aéroport international.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "AboutPage",
        name: "À propos de L'Escale Vanille à Fa'a'ā, Tahiti",
        description: frDesc,
        path: "/about",
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "À propos", path: "/about" },
        ],
        "fr"
      ),
      buildLodgingBusinessJsonLd(primaryProperty, {
        locale: "fr",
        description: frDesc,
        isPrimary: true,
        roomAmenitiesTranslator: (name) => translateText(name, "fr"),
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
