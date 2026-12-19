import type { Metadata } from "next";
import { Cormorant_Garamond, Playfair_Display, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/global/SmoothScroll";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingCTA from "@/components/global/FloatingCTA";
import { BookingProvider } from "@/components/global/BookingContext";

const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
});

const fontHeading = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-heading",
});

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontButton = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-button",
});

export const metadata: Metadata = {
  title: {
    default: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    template: "%s | L'Escale Vanille - 500m de l'aéroport",
  },
  description:
    "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
  keywords: [
    "L'Escale Vanille",
    "accommodation near Tahiti Airport",
    "self-catering apartments in Tahiti",
    "accommodation in Fa'a'ā",
    "holiday apartments in French Polynesia",
    "accommodation near Papeete",
  ],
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
        url: "/images/secret_bay_exterior.jpg",
        width: 1200,
        height: 630,
        alt: "L'Escale Vanille - Self-Catering Apartments in Fa'a'ā, Tahiti",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    description:
      "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Self-catering apartments with private bathrooms, air conditioning, free Wi-Fi and parking 500 m from Tahiti-Faa'a Airport.",
    images: ["/images/secret_bay_exterior.jpg"],
  },
};

const lodgingJsonLd = {
  "@context": "https://schema.org",
  "@type": ["LodgingBusiness", "Apartment"],
  "name": "L'Escale Vanille - 500m de l'aéroport",
  "alternateName": "L'Escale Vanille Faa'a Tahiti",
  "description":
    "Self-catering holiday apartments in Faa'a, Tahiti, French Polynesia, located just 500 m (about a 7-minute walk) from Tahiti-Faa'a International Airport. Run by hosts Francky and Tevahine, the property offers air-conditioned apartments with private bathrooms and kitchenettes, free Wi-Fi, free private on-site parking, and a tropical garden. Licence 4801DTO-MT.",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "2 Aroa Aline",
    "addressLocality": "Faa'a",
    "addressRegion": "Tahiti",
    "postalCode": "98702",
    "addressCountry": "PF",
  },
  "telephone": "+68989735576",
  "image": "/images/secret_bay_exterior.jpg",
  "amenityFeature": [
    {
      "@type": "LocationFeatureSpecification",
      "name": "Air conditioning",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Private bathroom",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Self-catering kitchenette",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Free Wi-Fi",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Free private on-site parking",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Bicycle parking",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Weekly housekeeping",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Tropical garden & outdoor seating",
      "value": true,
    },
    {
      "@type": "LocationFeatureSpecification",
      "name": "Airport shuttle service",
      "value": true,
    }
  ],
  "hasMap": "https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontDisplay.variable} ${fontHeading.variable} ${fontSans.variable} ${fontButton.variable}`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(lodgingJsonLd) }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="antialiased bg-off-white text-deep-charcoal selection:bg-palm-green/20 selection:text-palm-green min-h-screen flex flex-col font-sans"
      >
        <BookingProvider>
          <SmoothScroll>
            <Navbar />
            <main className="flex-grow flex flex-col">
              {children}
            </main>
            <Footer />
            <FloatingCTA />
          </SmoothScroll>
        </BookingProvider>
      </body>
    </html>
  );
}
