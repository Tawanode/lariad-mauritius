import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildStandaloneBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("experiences", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Expériences et visites à Tahiti | L'Escale Vanille",
    description:
      "Explorez Tahiti autour de Fa'a'ā : Pointe Vénus, Papeete, le marché de Papeete et les cascades de l'île depuis L'Escale Vanille.",
    canonicalPath: "/fr/experiences",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/pointe_venus.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchExperiencesPage() {
  const cms = await getPublishedCmsPageBySlug("experiences", "fr");
  if (!cms) return null;
  const breadcrumbJsonLd = buildStandaloneBreadcrumbJsonLd(
    [
      { name: "Accueil", path: "/" },
      { name: "Expériences", path: "/experiences" },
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
