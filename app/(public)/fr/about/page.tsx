import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildStandaloneBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("about", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "À propos de L'Escale Vanille à Fa'a'ā, Tahiti",
    description:
      "Rencontrez Francky et Tevahine, vos hôtes à L'Escale Vanille à Fa'a'ā, Tahiti, à seulement 500 mètres de l'aéroport international.",
    canonicalPath: "/fr/about",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchAboutPage() {
  const cms = await getPublishedCmsPageBySlug("about", "fr");
  if (!cms) return null;
  const breadcrumbJsonLd = buildStandaloneBreadcrumbJsonLd(
    [
      { name: "Accueil", path: "/" },
      { name: "À propos", path: "/about" },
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
