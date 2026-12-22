import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  getPublishedPropertyBySlug,
  getPublishedSlugRedirect,
} from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildLodgingBusinessJsonLd,
  buildWebPageJsonLd,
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
      buildWebPageJsonLd({
        type: "WebPage",
        name: property.seo?.title ?? `${property.name} | L'Escale Vanille`,
        description:
          property.seo?.description ??
          property.shortDescription ??
          `Discover ${property.name} in French Polynesia.`,
        path: `/properties/${property.slug}`,
        locale: "en",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd([
        { name: "Home", path: "/" },
        { name: "Our Properties", path: "/properties" },
        { name: property.name, path: `/properties/${property.slug}` },
      ]),
      buildLodgingBusinessJsonLd(property, {
        locale: "en",
        isPrimary: property.slug === "lescale-vanille",
        includeRooms: true,
        propertyPath: `/properties/${property.slug}`,
      }),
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
