import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  getPublishedPropertyBySlug,
  getPublishedSlugRedirect,
} from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import PropertyDetailView from "@/components/properties/PropertyDetailView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}): Promise<Metadata> {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);

  if (!property) {
    return buildPageMetadata({
      title: "Property Not Found | L'Escale Vanille",
      description: "The requested property could not be found.",
      canonicalPath: `/properties/${propertySlug}`,
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: property.seo?.title ?? `${property.name} | L'Escale Vanille`,
    description:
      property.seo?.description ??
      property.shortDescription ??
      `Discover ${property.name} in French Polynesia.`,
    canonicalPath: property.seo?.canonicalPath ?? `/properties/${property.slug}`,
    ogImage: property.seo?.ogImageUrl ?? property.ogImage?.url ?? undefined,
    ogImageAlt: property.seo?.ogImageAlt ?? property.name,
    noindex: property.seo?.noindex ?? false,
  });
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);

  if (!property) {
    const slugRedirect = await getPublishedSlugRedirect(
      `/properties/${propertySlug}`
    );
    if (slugRedirect) {
      redirect(slugRedirect.destinationPath);
    }
    notFound();
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Our Properties",
            item: "/properties",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: property.name,
            item: `/properties/${property.slug}`,
          },
        ],
      },
      {
        "@type": "LodgingBusiness",
        name: property.legalName ?? property.name,
        description: property.shortDescription ?? property.fullDescription,
        ...(property.phone ? { telephone: property.phone } : {}),
        ...(property.heroImage ? { image: property.heroImage.url } : {}),
        address: {
          "@type": "PostalAddress",
          streetAddress: property.addressLine ?? undefined,
          addressLocality: property.city ?? undefined,
          addressRegion: property.region ?? undefined,
          postalCode: property.postalCode ?? undefined,
          addressCountry: property.countryCode,
        },
        ...(property.latitude !== null && property.longitude !== null
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: property.latitude,
                longitude: property.longitude,
              },
            }
          : {}),
        ...(property.amenities.length > 0
          ? {
              amenityFeature: property.amenities.map((a) => ({
                "@type": "LocationFeatureSpecification",
                name: a.name,
                value: true,
              })),
            }
          : {}),
      },
    ],
  };

  const template = await getPublishedCmsTemplateForEntity({
    templateType: "property_detail_template",
    property,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {template && template.sections.length > 0 ? (
        <CmsPublicPageRenderer data={template} />
      ) : (
        <PropertyDetailView property={property} />
      )}
    </>
  );
}
