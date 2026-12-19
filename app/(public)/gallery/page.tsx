import type { Metadata } from "next";
import GalleryContent from "@/components/gallery/GalleryContent";
import { getPublishedGalleryData } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Photo Gallery – L'Escale Vanille, Tahiti Accommodation",
  },
  description:
    "Explore photographs of L'Escale Vanille's self-catering apartments, private bathrooms, kitchenettes and tropical surroundings in Fa'a'ā, Tahiti.",
  alternates: {
    canonical: "/gallery",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Photo Gallery – L'Escale Vanille, Tahiti Accommodation",
    description:
      "Explore photographs of L'Escale Vanille's self-catering apartments, private bathrooms, kitchenettes and tropical surroundings in Fa'a'ā, Tahiti.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    images: [
      {
        url: "/images/lescale-vanille-exterior.webp",
        width: 1400,
        height: 1050,
        alt: "L'Escale Vanille tropical exterior and garden setting in Fa'a'ā, Tahiti",
      },
    ],
    type: "website",
  },
};

export default async function GalleryPage() {
  const { items, properties } = await getPublishedGalleryData();

  const galleryStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          { "@type": "ListItem", position: 2, name: "Gallery", item: "/gallery" },
        ],
      },
      {
        "@type": "ImageGallery",
        name: "L'Escale Vanille Photo Gallery",
        description:
          "Curated photographs of L'Escale Vanille self-catering apartments, private facilities, tropical gardens, and nearby Tahiti attractions in Fa'a'ā, French Polynesia.",
        url: "/gallery",
        associatedMedia: items.map((item) => ({
          "@type": "ImageObject",
          contentUrl: item.src,
          name: item.caption,
          description: item.alt,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(galleryStructuredData),
        }}
      />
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
    </>
  );
}
