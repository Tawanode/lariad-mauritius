import type { Metadata } from "next";
import GalleryContent from "@/components/gallery/GalleryContent";
import { getPublishedGalleryData } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
  toAbsoluteAssetUrl,
} from "@/lib/seo/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("gallery");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "Photo Gallery – L'Escale Vanille, Tahiti Accommodation",
    description:
      cms?.seo?.description ??
      "Explore photographs of L'Escale Vanille's self-catering apartments, private bathrooms, kitchenettes and tropical surroundings in Fa'a'ā, Tahiti.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/gallery",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "L'Escale Vanille tropical exterior and garden setting in Fa'a'ā, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function GalleryPage() {
  const [{ items, properties }, cms] = await Promise.all([
    getPublishedGalleryData(),
    getPublishedCmsPageBySlug("gallery"),
  ]);

  const galleryStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd([
        { name: "Home", path: "/" },
        { name: "Gallery", path: "/gallery" },
      ]),
      buildWebPageJsonLd({
        type: "ImageGallery",
        name: "L'Escale Vanille Photo Gallery",
        description:
          "Curated photographs of L'Escale Vanille self-catering apartments, private facilities, tropical gardens, and nearby Tahiti attractions in Fa'a'ā, French Polynesia.",
        path: "/gallery",
        locale: "en",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
        associatedMedia: items.map((item) => ({
          "@type": "ImageObject",
          contentUrl: toAbsoluteAssetUrl(item.src),
          name: item.caption,
          description: item.alt,
        })),
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(galleryStructuredData) }}
      />
      {cms && cms.sections.length > 0 ? (
        <CmsPublicPageRenderer data={cms} />
      ) : (
        <GalleryContent
          items={items.map((item) => ({
            id: item.id,
            src: item.src,
            alt: item.alt,
            caption: item.caption,
            category: item.categoryName,
            featured: item.featured,
            propertySlug: item.propertySlug,
            propertyName: item.propertyName,
          }))}
          properties={properties}
        />
      )}
    </>
  );
}
