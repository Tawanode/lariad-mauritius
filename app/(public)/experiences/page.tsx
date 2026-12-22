import type { Metadata } from "next";
import ExperiencesContent from "@/components/experiences/ExperiencesContent";
import { getPublishedExperiencesData } from "@/lib/repositories";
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
  const cms = await getPublishedCmsPageBySlug("experiences");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "Things to Do & Attractions in Tahiti | L'Escale Vanille",
    description:
      cms?.seo?.description ??
      "Explore Tahiti's beaches, local markets, natural attractions and Papeete highlights. Plan your island experience from L'Escale Vanille in Fa'a'ā.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/experiences",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/pointe_venus.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "Point Venus lighthouse and coastline in Tahiti, French Polynesia",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function ExperiencesPage() {
  const [{ experiences }, cms] = await Promise.all([
    getPublishedExperiencesData(),
    getPublishedCmsPageBySlug("experiences"),
  ]);
  const attractions = experiences.filter((e) => e.slug !== "tahiti-faa-a-airport");

  const experiencesStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: "Things to Do in Tahiti & Nearby Attractions",
        description:
          "Explore Tahiti's beaches, local markets, natural attractions and Papeete highlights from L'Escale Vanille in Fa'a'ā.",
        path: "/experiences",
        locale: "en",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd([
        { name: "Home", path: "/" },
        { name: "Island Experiences", path: "/experiences" },
      ]),
      {
        "@type": "ItemList",
        name: "Nearby Attractions in Tahiti",
        itemListElement: attractions.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "TouristAttraction",
            name: item.title,
            description: item.description ?? undefined,
            ...(item.image ? { image: toAbsoluteAssetUrl(item.image.url) } : {}),
            ...(item.category ? { touristType: item.category } : {}),
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(experiencesStructuredData) }}
      />
      {cms && cms.sections.length > 0 ? (
        <CmsPublicPageRenderer data={cms} />
      ) : (
        <ExperiencesContent />
      )}
    </>
  );
}
