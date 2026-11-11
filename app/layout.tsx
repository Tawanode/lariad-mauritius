import type { Metadata } from "next";
import { Cormorant_Garamond, Playfair_Display, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/global/SmoothScroll";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingCTA from "@/components/global/FloatingCTA";

const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-display",
});

const fontHeading = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-heading",
});

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontButton = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-button",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ellasunstar.com"),
  title: "Ella Sun Star Guest House | Mountain Views in Ella",
  description:
    "Stay at Ella Sun Star Guest House in Sri Lanka. Enjoy spacious rooms, mountain-view balconies, breakfast, free Wi-Fi and peaceful hillside surroundings.",
  keywords: [
    "Ella Sun Star Guest House",
    "Sun Star - Ella Hotel",
    "Guest house in Ella, Sri Lanka",
    "Ella accommodation with mountain views",
    "Family guest house in Ella",
    "Mountain-view rooms in Ella",
    "Ella bed and breakfast",
    "Accommodation near Ella Rock",
    "Sri Lankan guest house"
  ],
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
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ella Sun Star Guest House",
    description: "Enjoy spacious rooms, scenic mountain views, and a relaxing stay in Ella, Sri Lanka.",
    images: ["/images/ella_sun_star_exterior.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Hotel",
  "name": "Ella Sun Star Guest House",
  "alternateName": "Sun Star - Ella Hotel",
  "description":
    "3-star mountain-view guest house offering spacious accommodation, private balconies, complimentary Wi-Fi, private parking, and warm local hospitality in Uva Karandagolla, Ella, Sri Lanka.",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "12th Mile Post, Uva Karandagolla",
    "addressLocality": "Ella",
    "postalCode": "90091",
    "addressCountry": "LK"
  },
  "telephone": "+94774260499",
  "image": "/images/ella_sun_star_exterior.jpg",
  "priceRange": "LKR",
  "starRating": {
    "@type": "Rating",
    "ratingValue": "3"
  },
  "amenityFeature": [
    { "@type": "LocationFeatureSpecification", "name": "Mountain Views", "value": true },
    { "@type": "LocationFeatureSpecification", "name": "Private Balcony or Terrace", "value": true },
    { "@type": "LocationFeatureSpecification", "name": "Free Wi-Fi", "value": true },
    { "@type": "LocationFeatureSpecification", "name": "Free Private Parking", "value": true },
    { "@type": "LocationFeatureSpecification", "name": "Private En-Suite Bathrooms", "value": true },
    { "@type": "LocationFeatureSpecification", "name": "Breakfast Service", "value": true }
  ]
};

import { BookingProvider } from "@/components/global/BookingContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontSans.variable} ${fontDisplay.variable} ${fontHeading.variable} ${fontButton.variable} h-full antialiased overflow-x-hidden`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col font-sans bg-off-white text-deep-charcoal selection:bg-palm-green selection:text-white overflow-x-hidden w-full">
        <BookingProvider>
          <SmoothScroll>
            <Navbar />
            <main className="flex-1 overflow-x-hidden w-full">{children}</main>
            <Footer />
            <FloatingCTA />
          </SmoothScroll>
        </BookingProvider>
      </body>
    </html>
  );
}
