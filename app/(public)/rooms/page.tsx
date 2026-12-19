import type { Metadata } from "next";
import RoomsContent from "@/components/rooms/RoomsContent";
import { getPrimaryPublishedProperty } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Self-Catering Apartments in Tahiti | L'Escale Vanille",
  },
  description:
    "Discover studio and one-bedroom holiday apartments in Fa'a'ā, Tahiti, with private bathrooms and kitchenettes, just 500 metres from Tahiti Airport.",
  alternates: {
    canonical: "/rooms",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Self-Catering Apartments in Tahiti | L'Escale Vanille",
    description:
      "Discover studio and one-bedroom holiday apartments in Fa'a'ā, Tahiti, with private bathrooms and kitchenettes, just 500 metres from Tahiti Airport.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    images: [
      {
        url: "/images/lescale-vanille-studio-bedroom.webp",
        width: 1200,
        height: 630,
        alt: "Self-catering apartment at L'Escale Vanille in Fa'a'ā, Tahiti",
      },
    ],
    type: "website",
  },
};

export default async function RoomsPage() {
  const primaryProperty = await getPrimaryPublishedProperty();
  const dbRooms = primaryProperty?.rooms ?? [];

  const roomsStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Rooms & Accommodation",
            item: "/rooms",
          },
        ],
      },
      {
        "@type": "ItemList",
        name: `Self-Catering Apartments at ${primaryProperty?.name ?? "L'Escale Vanille"}`,
        itemListElement: dbRooms.map((room, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Apartment",
            name: room.name,
            description: room.shortDescription ?? undefined,
            ...(room.heroImage ? { image: room.heroImage.url } : {}),
            url: `/properties/${primaryProperty?.slug ?? "lescale-vanille"}/rooms/${room.slug}`,
            occupancy: {
              "@type": "QuantitativeValue",
              maxValue: room.maxGuests,
              unitText: "guests",
            },
            amenityFeature: room.amenities.map((amenity) => ({
              "@type": "LocationFeatureSpecification",
              name: amenity.name,
              value: true,
            })),
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(roomsStructuredData) }}
      />
      <RoomsContent />
    </>
  );
}
