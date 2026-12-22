import type { Metadata } from "next";
import RoomsContent from "@/components/rooms/RoomsContent";
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildApartmentJsonLd,
  buildBreadcrumbListJsonLd,
  buildWebPageJsonLd,
} from "@/lib/seo/structured-data";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("rooms");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "Self-Catering Apartments in Tahiti | L'Escale Vanille",
    description:
      cms?.seo?.description ??
      "Discover Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) at L'Escale Vanille in Fa'a'ā, Tahiti — each sleeping up to 4 guests, just 500 metres from Tahiti Airport.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/rooms",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-studio-bedroom.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "Self-catering apartment at L'Escale Vanille in Fa'a'ā, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function RoomsPage() {
  const [primaryProperty, cms] = await Promise.all([
    getPrimaryPublishedProperty(),
    getPublishedCmsPageBySlug("rooms"),
  ]);
  const dbRooms = primaryProperty?.rooms ?? [];

  const roomsStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "WebPage",
        name: cms?.seo?.title ?? "Self-Catering Apartments in Tahiti | L'Escale Vanille",
        description:
          cms?.seo?.description ??
          "Discover Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) at L'Escale Vanille in Fa'a'ā, Tahiti — each sleeping up to 4 guests, just 500 metres from Tahiti Airport.",
        path: "/rooms",
        locale: "en",
        includeBreadcrumbRef: true,
        aboutBusiness: true,
      }),
      buildBreadcrumbListJsonLd([
        { name: "Home", path: "/" },
        { name: "Rooms & Accommodation", path: "/rooms" },
      ]),
      ...(primaryProperty && dbRooms.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Self-Catering Apartments at ${primaryProperty.name}`,
              itemListElement: dbRooms.map((room, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: buildApartmentJsonLd(room, primaryProperty, {
                  locale: "en",
                  isPrimaryProperty: primaryProperty.slug === "lescale-vanille",
                }),
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(roomsStructuredData) }}
      />
      {cms && cms.sections.length > 0 ? (
        <CmsPublicPageRenderer data={cms} />
      ) : (
        <RoomsContent />
      )}
    </>
  );
}
