import type { Metadata } from "next";
import ContactContent from "@/components/contact/ContactContent";

export const metadata: Metadata = {
  title: "Contact & Directions | Ella Sun Star Guest House, Ella",
  description:
    "Contact Ella Sun Star Guest House at 12th Mile Post, Uva Karandagolla, Ella, Sri Lanka. Enquire about mountain-view rooms, breakfast, and availability.",
  openGraph: {
    title: "Contact & Directions | Ella Sun Star Guest House, Ella",
    description:
      "Contact Ella Sun Star Guest House at 12th Mile Post, Uva Karandagolla, Ella, Sri Lanka. Enquire about mountain-view rooms, breakfast, and availability.",
    url: "https://ellasunstar.com/contact",
    siteName: "Ella Sun Star Guest House",
    images: [
      {
        url: "/images/ella_sun_star_exterior.jpg",
        width: 1200,
        height: 630,
        alt: "Contact Ella Sun Star Guest House in Ella, Sri Lanka",
      },
    ],
  },
};

export default function ContactPage() {
  return <ContactContent />;
}
