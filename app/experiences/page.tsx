import type { Metadata } from "next";
import ExperiencesContent from "@/components/experiences/ExperiencesContent";

export const metadata: Metadata = {
  title: "Explore Ella & Nearby Attractions | Ella Sun Star Guest House",
  description:
    "Discover scenic mountain landscapes, Ravana's Cave, Ella Rock, and the Nine Arch Bridge while staying at Ella Sun Star Guest House in Uva Karandagolla, Ella.",
  openGraph: {
    title: "Explore Ella & Nearby Attractions | Ella Sun Star Guest House",
    description:
      "Discover scenic mountain landscapes, Ravana's Cave, Ella Rock, and the Nine Arch Bridge while staying at Ella Sun Star Guest House in Uva Karandagolla, Ella.",
    url: "https://ellasunstar.com/experiences",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/tea_plantations_ella.jpg",
        width: 1200,
        height: 630,
        alt: "Explore Ella, Sri Lanka with Ella Sun Star Guest House",
      },
    ],
  },
};

export default function ExperiencesPage() {
  return <ExperiencesContent />;
}
