import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildStandaloneBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("gallery", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Galerie photos | L'Escale Vanille, Fa'a'ā, Tahiti",
    description:
      "Parcourez les photos de L'Escale Vanille à Fa'a'ā, Tahiti : Vanira Iti, Vanira Nui, le jardin tropical et les alentours.",
    canonicalPath: "/fr/gallery",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchGalleryPage() {
  const cms = await getPublishedCmsPageBySlug("gallery", "fr");
  if (!cms) return null;
  const breadcrumbJsonLd = buildStandaloneBreadcrumbJsonLd(
    [
      { name: "Accueil", path: "/" },
      { name: "Galerie", path: "/gallery" },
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
