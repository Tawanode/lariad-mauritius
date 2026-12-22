import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getPublishedPropertyBySlug,
  getPublishedRoomBySlug,
  getPublishedSlugRedirect,
} from "@/lib/repositories";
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
  params: Promise<{ propertySlug: string; roomSlug: string }>;
}): Promise<Metadata> {
  const { propertySlug, roomSlug } = await params;
  const detail = await getPublishedRoomBySlug(propertySlug, roomSlug);
  if (!detail) {
    return buildPageMetadata({
      locale: "fr",
      title: "Appartement introuvable | L'Escale Vanille",
      description: "L'hébergement demandé est introuvable.",
      canonicalPath: `/fr/properties/${propertySlug}/rooms/${roomSlug}`,
      noindex: true,
    });
  }
  const categoryFr = translateText(detail.room.categoryLabel ?? "Appartement", "fr");
  const normalizedCategory =
    categoryFr.toLowerCase().includes("rez-de-chauss")
      ? "Rez-de-chaussée"
      : categoryFr.toLowerCase().includes("étage")
        ? "Appartement à l'étage"
        : categoryFr;
  const frTitleWithLocation = `${detail.room.name} – ${normalizedCategory}, Tahiti | ${detail.property.name}`;
  const frTitle =
    frTitleWithLocation.length <= 60
      ? frTitleWithLocation
      : `${detail.room.name} – ${normalizedCategory} | ${detail.property.name}`;

  return buildPageMetadata({
    locale: "fr",
    title: frTitle,
    description: translateText(
      detail.room.shortDescription ??
        detail.room.fullDescription ??
        `${detail.room.name} à ${detail.property.name}.`,
      "fr"
    ),
    canonicalPath: `/fr/properties/${detail.property.slug}/rooms/${detail.room.slug}`,
    ogImage: detail.room.heroImage?.url ?? undefined,
    ogImageAlt: detail.room.name,
    noindex: detail.seo?.noindex ?? false,
  });
}

export default async function FrenchRoomDetailPage({
  params,
}: {
  params: Promise<{ propertySlug: string; roomSlug: string }>;
}) {
  const { propertySlug, roomSlug } = await params;
  const detail = await getPublishedRoomBySlug(propertySlug, roomSlug);
  if (!detail) {
    const redirectMatch = await getPublishedSlugRedirect(
      `/properties/${propertySlug}/rooms/${roomSlug}`
    );
    if (redirectMatch) {
      permanentRedirect(`/fr${redirectMatch.destinationPath}`);
    }
    notFound();
  }

  const fullProperty = await getPublishedPropertyBySlug(propertySlug);
  const template = await getPublishedCmsTemplateForEntity({
    templateType: "room_detail_template",
    property: fullProperty,
    room: detail.room,
    roomGallery: detail.gallery,
    locale: "fr",
  });

  const frRoomDesc = translateText(
    detail.room.fullDescription ?? detail.room.shortDescription ?? "",
    "fr"
  );
  const propForApartment = {
    slug: detail.property.slug,
    name: detail.property.name,
    latitude: fullProperty?.latitude ?? detail.property.latitude,
    longitude: fullProperty?.longitude ?? detail.property.longitude,
    checkInPolicy: fullProperty?.checkInPolicy ?? detail.property.checkInPolicy,
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: `${detail.room.name} | ${detail.property.name}, Tahiti`,
        description: frRoomDesc || undefined,
        path: `/properties/${detail.property.slug}/rooms/${detail.room.slug}`,
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Nos Hébergements", path: "/properties" },
          { name: detail.property.name, path: `/properties/${detail.property.slug}` },
          { name: "Appartements", path: `/properties/${detail.property.slug}/rooms` },
          {
            name: detail.room.name,
            path: `/properties/${detail.property.slug}/rooms/${detail.room.slug}`,
          },
        ],
        "fr"
      ),
      buildApartmentJsonLd(detail.room, propForApartment, {
        locale: "fr",
        description: frRoomDesc || undefined,
        isPrimaryProperty: detail.property.slug === "lescale-vanille",
        amenityTranslator: (name) => translateText(name, "fr"),
      }),
    ],
  };

  if (!template || template.sections.length === 0) notFound();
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
