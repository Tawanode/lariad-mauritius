import type { Metadata } from "next";
import ExperiencesContent from "@/components/experiences/ExperiencesContent";
import { getPublishedExperiencesData } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Things to Do in Tahiti & Nearby Attractions | L'Escale Vanille",
  },
  description:
    "Explore Tahiti's beaches, local markets, natural attractions and Papeete highlights. Plan your island experience from L'Escale Vanille in Fa'a'ā.",
  alternates: {
    canonical: "/experiences",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Things to Do in Tahiti & Nearby Attractions | L'Escale Vanille",
    description:
      "Explore Tahiti's beaches, local markets, natural attractions and Papeete highlights. Plan your island experience from L'Escale Vanille in Fa'a'ā.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    images: [
      {
        url: "/images/pointe_venus.webp",
        width: 1400,
        height: 1050,
        alt: "Point Venus lighthouse and coastline in Tahiti, French Polynesia",
      },
    ],
    type: "website",
  },
};

export default async function ExperiencesPage() {
  const { experiences } = await getPublishedExperiencesData();
  const attractions = experiences.filter((e) => e.slug !== "tahiti-faa-a-airport");

  const experiencesStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "Things to Do in Tahiti & Nearby Attractions",
        description:
          "Explore Tahiti's beaches, local markets, natural attractions and Papeete highlights from L'Escale Vanille in Fa'a'ā.",
        url: "/experiences",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Island Experiences",
            item: "/experiences",
          },
        ],
      },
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
            ...(item.image ? { image: item.image.url } : {}),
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(experiencesStructuredData),
        }}
      />
      <ExperiencesContent />
    </>
  );
}
