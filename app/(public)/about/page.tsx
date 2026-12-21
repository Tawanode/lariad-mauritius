import type { Metadata } from "next";
import AboutContent from "@/components/about/AboutContent";
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("about");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "About L'Escale Vanille | Accommodation in Tahiti",
    description:
      cms?.seo?.description ??
      "Discover L'Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa'a'ā, Tahiti, French Polynesia.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/about",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-tropical-garden.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "Tropical garden and apartments at L'Escale Vanille in Fa'a'ā, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function AboutPage() {
  const [primaryProperty, cms] = await Promise.all([
    getPrimaryPublishedProperty(),
    getPublishedCmsPageBySlug("about"),
  ]);

  const aboutStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          { "@type": "ListItem", position: 2, name: "About", item: "/about" },
        ],
      },
      {
        "@type": "AboutPage",
        name: "About L'Escale Vanille | Accommodation in Tahiti",
        description:
          "Discover L'Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa'a'ā, Tahiti, French Polynesia.",
        url: "/about",
        about: {
          "@type": "LodgingBusiness",
          name: primaryProperty?.legalName ?? "L'Escale Vanille - 500m de l'aéroport",
          url: "/",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutStructuredData) }}
      />
      {cms && cms.sections.length > 0 ? (
        <CmsPublicPageRenderer data={cms} />
      ) : (
        <AboutContent />
      )}
    </>
  );
}
