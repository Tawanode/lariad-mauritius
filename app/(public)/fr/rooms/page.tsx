import type { Metadata } from "next";
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildApartmentJsonLd,
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("rooms", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Appartements indépendants à Tahiti | L'Escale Vanille",
    description:
      "Découvrez Vanira Iti (rez-de-chaussée) et Vanira Nui (étage) à L'Escale Vanille à Fa'a'ā, Tahiti — jusqu'à 4 personnes chacun, à 500 mètres de l'aéroport.",
    canonicalPath: "/fr/rooms",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-studio-bedroom.webp",
    ogImageAlt: "Appartement indépendant à L'Escale Vanille, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchRoomsPage() {
  const [cms, primaryProperty] = await Promise.all([
    getPublishedCmsPageBySlug("rooms", "fr"),
    getPrimaryPublishedProperty(),
  ]);
  if (!cms) return null;

  const frDesc =
    "Découvrez Vanira Iti (rez-de-chaussée) et Vanira Nui (à l'étage) à L'Escale Vanille à Fa'a'ā, Tahiti — jusqu'à 4 personnes chacun, à 500 mètres de l'aéroport.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: "Appartements indépendants à Tahiti | L'Escale Vanille",
        description: frDesc,
        path: "/rooms",
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Appartements", path: "/rooms" },
        ],
        "fr"
      ),
      ...(primaryProperty && primaryProperty.rooms.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Appartements indépendants à ${primaryProperty.name}`,
              itemListElement: primaryProperty.rooms.map((room, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: buildApartmentJsonLd(room, primaryProperty, {
                  locale: "fr",
                  description: translateText(room.shortDescription ?? "", "fr") || undefined,
                  isPrimaryProperty: primaryProperty.slug === "lescale-vanille",
                  amenityTranslator: (name) => translateText(name, "fr"),
                }),
              })),
            },
          ]
        : []),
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
