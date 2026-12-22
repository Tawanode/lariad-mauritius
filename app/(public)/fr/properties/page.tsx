import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("properties", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Nos Hébergements à Tahiti | L'Escale Vanille",
    description:
      "Découvrez L'Escale Vanille à Fa'a'ā, Tahiti : deux appartements indépendants proches de l'aéroport international de Tahiti-Faa'a.",
    canonicalPath: "/fr/properties",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchPropertiesPage() {
  const cms = await getPublishedCmsPageBySlug("properties", "fr");
  if (!cms) return null;
  return <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />;
}
