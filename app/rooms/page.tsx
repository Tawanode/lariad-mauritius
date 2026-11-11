import type { Metadata } from "next";
import RoomsContent from "@/components/rooms/RoomsContent";

export const metadata: Metadata = {
  title: "Rooms & Suites | Ella Sun Star Guest House, Ella",
  description:
    "Discover comfortable mountain-view accommodation at Ella Sun Star Guest House in Ella, Sri Lanka. Junior Suite and Family Room options with private balconies.",
  openGraph: {
    title: "Rooms & Suites | Ella Sun Star Guest House, Ella",
    description:
      "Discover comfortable mountain-view accommodation at Ella Sun Star Guest House in Ella, Sri Lanka. Junior Suite and Family Room options with private balconies.",
    url: "https://ellasunstar.com/rooms",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/junior_suite_mountain_view.jpg",
        width: 1200,
        height: 630,
        alt: "Junior Suite with Mountain View at Ella Sun Star Guest House",
      },
    ],
  },
};

export default function RoomsPage() {
  return <RoomsContent />;
}
