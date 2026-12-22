import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPropertyBySlug } from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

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
    title: `Appartements à ${property.name} | L'Escale Vanille`,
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

  const template = await getPublishedCmsTemplateForEntity({
    templateType: "property_rooms_template",
    property,
    locale: "fr",
  });
  if (!template) notFound();
  return <CmsPublicPageRenderer data={{ ...template, locale: "fr" }} />;
}
