import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPropertyBySlug } from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  toAbsoluteAssetUrl,
  toCanonicalAbsoluteUrl,
} from "@/lib/seo/structured-data";
import PropertyDetailView from "@/components/properties/PropertyDetailView";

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
      title: "Hébergement introuvable | L'Escale Vanille",
      description: "L'établissement demandé est introuvable.",
      canonicalPath: `/fr/properties/${propertySlug}`,
      noindex: true,
    });
  }
  return buildPageMetadata({
    locale: "fr",
    title: `${property.name} | Tahiti, Polynésie française`,
    description:
      property.shortDescription ??
      `Découvrez ${property.name} à Fa'a'ā, Tahiti.`,
    canonicalPath: `/fr/properties/${property.slug}`,
    ogImage: property.heroImage?.url ?? undefined,
  });
}

export default async function FrenchPropertyDetailPage({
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
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Nos Hébergements", path: "/properties" },
          { name: property.name, path: `/properties/${property.slug}` },
        ],
        "fr"
      ),
      {
        "@type": "LodgingBusiness",
        name: property.legalName ?? property.name,
        url: toCanonicalAbsoluteUrl(`/properties/${property.slug}`, "fr"),
        description: property.shortDescription ?? property.fullDescription,
        ...(property.phone ? { telephone: property.phone } : {}),
        ...(property.heroImage
          ? { image: toAbsoluteAssetUrl(property.heroImage.url) }
          : {}),
      },
    ],
  };

  const template = await getPublishedCmsTemplateForEntity({
    templateType: "property_detail_template",
    property,
    locale: "fr",
  });

  if (template && template.sections.length > 0) {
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
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PropertyDetailView property={property} />
    </>
  );
}
