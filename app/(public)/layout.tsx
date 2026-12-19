import { SmoothScroll } from "@/components/global/SmoothScroll";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingCTA from "@/components/global/FloatingCTA";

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
  "image": "/images/lescale-vanille-exterior.webp",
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
    },
  ],
  "hasMap":
    "https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia",
};

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(lodgingJsonLd) }}
      />
      <SmoothScroll>
        <Navbar />
        <main className="flex-grow flex flex-col">{children}</main>
        <Footer />
        <FloatingCTA />
      </SmoothScroll>
    </>
  );
}
