import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Highlights from "@/components/home/Highlights";
import WelcomeStory from "@/components/home/WelcomeStory";
import RoomsPreview from "@/components/home/RoomsPreview";
import SharedSpaces from "@/components/home/SharedSpaces";
import LocalFlavors from "@/components/home/LocalFlavors";
import PropertyGallery from "@/components/home/PropertyGallery";
import GuestReviews from "@/components/home/GuestReviews";
import HomepageFAQ from "@/components/home/HomepageFAQ";
import FinalCTA from "@/components/home/FinalCTA";
import { getPrimaryPublishedProperty } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "L'Escale Vanille | Accommodation Near Tahiti Airport",
  },
  description:
    "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    description:
      "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    images: [
      {
        url: "/images/lescale-vanille-exterior.webp",
        width: 1200,
        height: 630,
        alt: "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
      },
    ],
    type: "website",
  },
};

export default async function Home() {
  const primaryProperty = await getPrimaryPublishedProperty();

  return (
    <div className="flex flex-col w-full">
      <Hero />
      <Highlights />
      <WelcomeStory />
      <RoomsPreview
        rooms={primaryProperty?.rooms}
        propertySlug={primaryProperty?.slug ?? "lescale-vanille"}
      />
      <SharedSpaces />
      <LocalFlavors />
      <PropertyGallery />
      <GuestReviews />
      <HomepageFAQ />
      <FinalCTA />
    </div>
  );
}
