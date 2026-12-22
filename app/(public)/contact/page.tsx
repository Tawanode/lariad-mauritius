import type { Metadata } from "next";
import ContactContent from "@/components/contact/ContactContent";
import { getPublishedProperties } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  toCanonicalAbsoluteUrl,
} from "@/lib/seo/structured-data";
import {
  buildRoomOptionsForProperty,
  DEFAULT_WHATSAPP_DIGITS,
  type PropertyEnquiryOption,
} from "@/lib/contact-enquiry";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("contact");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "Contact & Reservations | L'Escale Vanille, Tahiti",
    description:
      cms?.seo?.description ??
      "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/contact",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function ContactPage() {
  const [{ properties }, cms] = await Promise.all([
    getPublishedProperties(),
    getPublishedCmsPageBySlug("contact"),
  ]);
  const primary = properties[0] ?? null;

  const enquiryProperties: PropertyEnquiryOption[] = properties.map((p) => ({
    slug: p.slug,
    name: p.name,
    phone: p.phone ?? "+689 89 73 55 76",
    phoneDigits: p.phoneDigits ?? DEFAULT_WHATSAPP_DIGITS,
    rooms: buildRoomOptionsForProperty(
      p.rooms.map((r) => ({ slug: r.slug, name: r.name, maxGuests: r.maxGuests }))
    ),
  }));

  const contactStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd([
        { name: "Home", path: "/" },
        { name: "Contact & Reservations", path: "/contact" },
      ]),
      {
        "@type": "ContactPage",
        name: "Contact & Reservations | L'Escale Vanille, Tahiti",
        description:
          "Contact L'Escale Vanille in Fa'a'ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa'a Airport.",
        url: toCanonicalAbsoluteUrl("/contact"),
        mainEntity: {
          "@type": "LodgingBusiness",
          name: primary?.legalName ?? "L'Escale Vanille - 500m de l'aéroport",
          url: toCanonicalAbsoluteUrl("/"),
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactStructuredData) }}
      />
      {cms && cms.sections.length > 0 ? (
        <CmsPublicPageRenderer data={cms} />
      ) : (
        <ContactContent
          properties={enquiryProperties.length > 0 ? enquiryProperties : undefined}
        />
      )}
    </>
  );
}
