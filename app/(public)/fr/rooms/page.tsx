import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildStandaloneBreadcrumbJsonLd } from "@/lib/seo/structured-data";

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
  const cms = await getPublishedCmsPageBySlug("rooms", "fr");
  if (!cms) return null;
  const breadcrumbJsonLd = buildStandaloneBreadcrumbJsonLd(
    [
      { name: "Accueil", path: "/" },
      { name: "Appartements", path: "/rooms" },
    ],
    "fr"
  );
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />
    </>
  );
}
