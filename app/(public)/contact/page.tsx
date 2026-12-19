import type { Metadata } from "next";
import ContactContent from "@/components/contact/ContactContent";
import { getPublishedProperties } from "@/lib/repositories";
import {
  buildRoomOptionsForProperty,
  DEFAULT_WHATSAPP_DIGITS,
  type PropertyEnquiryOption,
} from "@/lib/contact-enquiry";

export const dynamic = "force-dynamic";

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

export default async function ContactPage() {
  const { properties } = await getPublishedProperties();
  const primary = properties[0] ?? null;

  const enquiryProperties: PropertyEnquiryOption[] = properties.map((p) => ({
    slug: p.slug,
    name: p.name,
    phone: p.phone ?? "+689 89 73 55 76",
    phoneDigits: p.phoneDigits ?? DEFAULT_WHATSAPP_DIGITS,
    rooms: buildRoomOptionsForProperty(
      p.rooms.map((r) => ({
        slug: r.slug,
        name: r.name,
        maxGuests: r.maxGuests,
      }))
    ),
  }));

  const contactStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Contact & Reservations",
            item: "/contact",
          },
        ],
      },
      {
        "@type": "ContactPage",
        name: "Contact & Reservations | L'Escale Vanille, Tahiti",
        description:
          "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
        url: "/contact",
        mainEntity: {
          "@type": "LodgingBusiness",
          name: primary?.legalName ?? "L'Escale Vanille - 500m de l'aéroport",
          url: "/",
          telephone: primary?.phone ?? "+68989735576",
          address: {
            "@type": "PostalAddress",
            streetAddress: primary?.addressLine ?? "2 Aroa Aline",
            addressLocality: primary?.city ?? "Faa'a",
            addressRegion: primary?.region ?? "Tahiti",
            postalCode: primary?.postalCode ?? "98702",
            addressCountry: primary?.countryCode ?? "PF",
          },
          ...(primary?.latitude !== null &&
          primary?.longitude !== null &&
          primary?.latitude !== undefined &&
          primary?.longitude !== undefined
            ? {
                geo: {
                  "@type": "GeoCoordinates",
                  latitude: primary.latitude,
                  longitude: primary.longitude,
                },
              }
            : {}),
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "reservations",
            telephone: primary?.phone ?? "+68989735576",
            availableLanguage: ["English", "French"],
          },
          ...(primary?.googleMapsUrl ? { hasMap: primary.googleMapsUrl } : {}),
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(contactStructuredData),
        }}
      />
      <ContactContent
        properties={enquiryProperties.length > 0 ? enquiryProperties : undefined}
      />
    </>
  );
}
