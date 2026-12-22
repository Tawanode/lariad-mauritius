import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPropertyBySlug } from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildApartmentJsonLd,
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}): Promise<Metadata> {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);
  if (!property) {
    return buildPageMetadata({
      locale: "fr",
      title: "Appartements introuvables | L'Escale Vanille",
      description: "Les appartements demandés sont introuvables.",
      canonicalPath: `/fr/properties/${propertySlug}/rooms`,
      noindex: true,
    });
  }
  return buildPageMetadata({
    locale: "fr",
    title: `Appartements indépendants | ${property.name}, Tahiti`,
    description: `Découvrez Vanira Iti et Vanira Nui à ${property.name} à Fa'a'ā, Tahiti.`,
    canonicalPath: `/fr/properties/${property.slug}/rooms`,
    ogImage: property.heroImage?.url ?? undefined,
  });
}

export default async function FrenchPropertyRoomsPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);
  if (!property) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: `Appartements indépendants | ${property.name}, Tahiti`,
        description: `Découvrez Vanira Iti et Vanira Nui à ${property.name} à Fa'a'ā, Tahiti.`,
        path: `/properties/${property.slug}/rooms`,
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Nos Hébergements", path: "/properties" },
          { name: property.name, path: `/properties/${property.slug}` },
          { name: "Appartements", path: `/properties/${property.slug}/rooms` },
        ],
        "fr"
      ),
      ...(property.rooms.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Appartements à ${property.name}`,
              itemListElement: property.rooms.map((room, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                item: buildApartmentJsonLd(room, property, {
                  locale: "fr",
                  description: translateText(room.shortDescription ?? "", "fr") || undefined,
                  isPrimaryProperty: property.slug === "lescale-vanille",
                  amenityTranslator: (name) => translateText(name, "fr"),
                }),
              })),
            },
          ]
        : []),
    ],
  };

  const template = await getPublishedCmsTemplateForEntity({
    templateType: "property_rooms_template",
    property,
    locale: "fr",
  });
  if (!template) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <CmsPublicPageRenderer data={{ ...template, locale: "fr" }} />
    </>
  );
}
