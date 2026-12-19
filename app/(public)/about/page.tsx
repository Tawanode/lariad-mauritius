import type { Metadata } from "next";
import AboutContent from "@/components/about/AboutContent";
import { getPrimaryPublishedProperty } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "About L'Escale Vanille | Accommodation in Tahiti",
  },
  description:
    "Discover L'Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa'a'ā, Tahiti, French Polynesia.",
  alternates: {
    canonical: "/about",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "About L'Escale Vanille | Accommodation in Tahiti",
    description:
      "Discover L'Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa'a'ā, Tahiti, French Polynesia.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    type: "website",
    images: [
      {
        url: "/images/lescale-vanille-tropical-garden.webp",
        width: 1200,
        height: 900,
        alt: "Tropical garden and apartments at L'Escale Vanille in Fa'a'ā, Tahiti",
      },
    ],
  },
};

export default async function AboutPage() {
  const primaryProperty = await getPrimaryPublishedProperty();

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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(aboutStructuredData),
        }}
      />
      <AboutContent />
    </>
  );
}
