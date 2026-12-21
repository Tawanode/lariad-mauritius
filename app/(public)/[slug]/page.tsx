import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPublishedCustomPageBySlug } from "@/lib/cms/public-data";
import { getPublishedSlugRedirect } from "@/lib/repositories";
import { isReservedPublicSlug } from "@/lib/cms/registry";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedPublicSlug(slug)) {
    return buildPageMetadata({
      title: "Page Not Found | L'Escale Vanille",
      description: "The requested page could not be found.",
      canonicalPath: `/${slug}`,
      noindex: true,
    });
  }

  const page = await getPublishedCustomPageBySlug(slug);
  if (!page) {
    return buildPageMetadata({
      title: "Page Not Found | L'Escale Vanille",
      description: "The requested page could not be found.",
      canonicalPath: `/${slug}`,
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: page.seo?.title ?? `${page.title} | L'Escale Vanille`,
    description:
      page.seo?.description ??
      `${page.title} — L'Escale Vanille in Fa'a'ā, Tahiti.`,
    canonicalPath: page.seo?.canonicalPath ?? `/${page.slug}`,
    ogImage: page.seo?.ogImageUrl ?? undefined,
    ogImageAlt: page.seo?.ogImageAlt ?? page.title,
    noindex: page.seo?.noindex ?? false,
  });
}

export default async function CustomCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (isReservedPublicSlug(slug)) {
    notFound();
  }

  const page = await getPublishedCustomPageBySlug(slug);
  if (!page) {
    const slugRedirect = await getPublishedSlugRedirect(`/${slug}`);
    if (slugRedirect) {
      redirect(slugRedirect.destinationPath);
    }
    notFound();
  }

  return <CmsPublicPageRenderer data={page} />;
}
