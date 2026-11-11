import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Highlights from "@/components/home/Highlights";
import WelcomeStory from "@/components/home/WelcomeStory";
import RoomsPreview from "@/components/home/RoomsPreview";
import SharedSpaces from "@/components/home/SharedSpaces";
import LocalFlavors from "@/components/home/LocalFlavors";
import GuestReviews from "@/components/home/GuestReviews";
import FinalCTA from "@/components/home/FinalCTA";

export const metadata: Metadata = {
  title: "Ella Sun Star Guest House | Mountain Views in Ella",
  description:
    "Stay at Ella Sun Star Guest House in Sri Lanka. Enjoy spacious rooms, mountain-view balconies, breakfast, free Wi-Fi and peaceful hillside surroundings.",
  openGraph: {
    title: "Ella Sun Star Guest House | Mountain Views in Ella",
    description:
      "Discover spacious accommodation, mountain views, breakfast, and a peaceful stay in Ella, Sri Lanka.",
    url: "https://ellasunstar.com",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/ella_sun_star_exterior.jpg",
        width: 1200,
        height: 630,
        alt: "Mountain scenery viewed from Ella Sun Star Guest House",
      },
    ],
  },
};

export default function Home() {
  return (
    <div className="flex flex-col w-full">
      <Hero />
      <Highlights />
      <WelcomeStory />
      <RoomsPreview />
      <SharedSpaces />
      <LocalFlavors />
      <GuestReviews />
      <FinalCTA />
    </div>
  );
}
