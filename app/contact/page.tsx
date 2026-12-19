import type { Metadata } from "next";
import ContactContent from "@/components/contact/ContactContent";

export const metadata: Metadata = {
  title: {
    absolute: "Contact & Reservations | L'Escale Vanille, Tahiti",
  },
  description:
    "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
  alternates: {
    canonical: "/contact",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Contact & Reservations | L'Escale Vanille, Tahiti",
    description:
      "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    type: "website",
    images: [
      {
        url: "/images/lescale-vanille-exterior.webp",
        width: 1400,
        height: 1050,
        alt: "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
      },
    ],
  },
};

const contactStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "/",
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Contact & Reservations",
          "item": "/contact",
        },
      ],
    },
    {
      "@type": "ContactPage",
      "name": "Contact & Reservations | L'Escale Vanille, Tahiti",
      "description":
        "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
      "url": "/contact",
      "mainEntity": {
        "@type": "LodgingBusiness",
        "name": "L'Escale Vanille - 500m de l'aéroport",
        "url": "/",
        "telephone": "+68989735576",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "2 Aroa Aline",
          "addressLocality": "Faa'a",
          "addressRegion": "Tahiti",
          "postalCode": "98702",
          "addressCountry": "PF",
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": -17.5639439,
          "longitude": -149.6113579,
        },
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "reservations",
          "telephone": "+68989735576",
          "availableLanguage": ["English", "French"],
        },
        "hasMap":
          "https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia",
      },
    },
  ],
};

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(contactStructuredData),
        }}
      />
      <ContactContent />
    </>
  );
}
