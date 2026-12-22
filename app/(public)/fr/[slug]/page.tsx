import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedCustomPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cms = await getPublishedCustomPageBySlug(slug, "fr");
  if (!cms) {
    return buildPageMetadata({
      locale: "fr",
      title: "Page introuvable | L'Escale Vanille",
      description: "La page demandée est introuvable.",
      canonicalPath: `/fr/${slug}`,
      noindex: true,
    });
  }
  return buildPageMetadata({
    locale: "fr",
    title: cms.seo?.title ?? `${cms.title} | L'Escale Vanille`,
    description: cms.seo?.description ?? cms.title,
    canonicalPath: `/fr/${slug}`,
    ogImage: cms.seo?.ogImageUrl ?? undefined,
    noindex: cms.seo?.noindex ?? false,
  });
}

export default async function FrenchCustomCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cms = await getPublishedCustomPageBySlug(slug, "fr");
  if (!cms || cms.sections.length === 0) notFound();
  return <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />;
}
