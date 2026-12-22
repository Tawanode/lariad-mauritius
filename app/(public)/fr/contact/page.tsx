import type { Metadata } from "next";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("contact", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Contact & Demandes | L'Escale Vanille, Tahiti",
    description:
      "Contactez L'Escale Vanille à Fa'a'ā, Tahiti par téléphone, WhatsApp ou formulaire pour toute question sur votre séjour.",
    canonicalPath: "/fr/contact",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchContactPage() {
  const cms = await getPublishedCmsPageBySlug("contact", "fr");
  if (!cms) return null;
  return <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />;
}
