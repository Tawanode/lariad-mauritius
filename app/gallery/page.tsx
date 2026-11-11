import type { Metadata } from "next";
import GalleryContent from "@/components/gallery/GalleryContent";

export const metadata: Metadata = {
  title: "Property & Destination Gallery | Ella Sun Star Guest House",
  description:
    "Explore photographs of Ella Sun Star Guest House, mountain-view balconies, spacious suites, and scenic landmarks in Ella, Sri Lanka.",
  openGraph: {
    title: "Property & Destination Gallery | Ella Sun Star Guest House",
    description:
      "Explore photographs of Ella Sun Star Guest House, mountain-view balconies, spacious suites, and scenic landmarks in Ella, Sri Lanka.",
    url: "https://ellasunstar.com/gallery",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/ella_sun_star_exterior.jpg",
        width: 1200,
        height: 630,
        alt: "Ella Sun Star Guest House Gallery",
      },
    ],
  },
};

export default function GalleryPage() {
  return <GalleryContent />;
}
