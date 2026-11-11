import type { Metadata } from "next";
import AboutContent from "@/components/about/AboutContent";

export const metadata: Metadata = {
  title: "About Us | Ella Sun Star Guest House, Ella",
  description:
    "Learn about Ella Sun Star Guest House, a 3-star mountain-view guest house in Uva Karandagolla, Ella, Sri Lanka. Spacious suites, private balconies, and warm hospitality.",
  openGraph: {
    title: "About Us | Ella Sun Star Guest House, Ella",
    description:
      "Learn about Ella Sun Star Guest House, a 3-star mountain-view guest house in Uva Karandagolla, Ella, Sri Lanka. Spacious suites, private balconies, and warm hospitality.",
    url: "https://ellasunstar.com/about",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/ella_sun_star_exterior.jpg",
        width: 1200,
        height: 630,
        alt: "About Ella Sun Star Guest House in Uva Karandagolla, Ella",
      },
    ],
  },
};

export default function AboutPage() {
  return <AboutContent />;
}
