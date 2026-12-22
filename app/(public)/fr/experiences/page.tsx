import type { Metadata } from "next";
import { getPublishedExperiencesData } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
  toAbsoluteAssetUrl,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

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
  const [cms, { experiences }] = await Promise.all([
    getPublishedCmsPageBySlug("experiences", "fr"),
    getPublishedExperiencesData(),
  ]);
  if (!cms) return null;

  const attractions = experiences.filter((e) => e.slug !== "tahiti-faa-a-airport");
  const frDesc =
    "Explorez Tahiti autour de Fa'a'ā : Pointe Vénus, Papeete, le marché de Papeete et les cascades de l'île depuis L'Escale Vanille.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: "Expériences et visites à Tahiti | L'Escale Vanille",
        description: frDesc,
        path: "/experiences",
        locale: "fr",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Expériences", path: "/experiences" },
        ],
        "fr"
      ),
      {
        "@type": "ItemList",
        name: "Attractions et lieux à découvrir à Tahiti",
        itemListElement: attractions.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "TouristAttraction",
            name: translateText(item.title, "fr"),
            description: item.description
              ? translateText(item.description, "fr")
              : undefined,
            ...(item.image ? { image: toAbsoluteAssetUrl(item.image.url) } : {}),
            ...(item.category
              ? { touristType: translateText(item.category, "fr") }
              : {}),
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />
    </>
  );
}
