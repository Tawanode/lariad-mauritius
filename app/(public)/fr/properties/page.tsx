import type { Metadata } from "next";
import { getPublishedProperties } from "@/lib/repositories";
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
  const cms = await getPublishedCmsPageBySlug("properties", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Nos Hébergements à Tahiti | L'Escale Vanille",
    description:
      "Découvrez L'Escale Vanille à Fa'a'ā, Tahiti : deux appartements indépendants proches de l'aéroport international de Tahiti-Faa'a.",
    canonicalPath: "/fr/properties",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchPropertiesPage() {
  const [cms, { properties }] = await Promise.all([
    getPublishedCmsPageBySlug("properties", "fr"),
    getPublishedProperties(),
  ]);
  if (!cms) return null;

  const frDesc =
    "Découvrez L'Escale Vanille à Fa'a'ā, Tahiti : deux appartements indépendants proches de l'aéroport international de Tahiti-Faa'a.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: "Nos Hébergements à Tahiti | L'Escale Vanille",
        description: frDesc,
        path: "/properties",
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Nos Hébergements", path: "/properties" },
        ],
        "fr"
      ),
      ...(properties.length > 0
        ? [
            {
              "@type": "ItemList",
              name: "Hébergements L'Escale Vanille",
              itemListElement: properties.map((prop, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                item: buildLodgingBusinessJsonLd(prop, {
                  locale: "fr",
                  description: frDesc,
                  isPrimary: prop.slug === "lescale-vanille",
                  includeRooms: true,
                  propertyPath: `/properties/${prop.slug}`,
                  roomAmenitiesTranslator: (name) => translateText(name, "fr"),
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
