import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BedDouble, ChevronRight, Users } from "lucide-react";
import { getPublishedPropertyBySlug } from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import PropertyBookingCTA from "@/components/public/PropertyBookingCTA";
import AmenityIcon from "@/components/public/AmenityIcon";
import FaqAccordion from "@/components/public/FaqAccordion";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}): Promise<Metadata> {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);

  if (!property) {
    return buildPageMetadata({
      title: "Accommodation Not Found | L'Escale Vanille",
      description: "The requested accommodation listing could not be found.",
      canonicalPath: `/properties/${propertySlug}/rooms`,
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: `Rooms & Apartments at ${property.name}`,
    description: `Compare published self-catering rooms and apartments at ${property.name}${
      property.city ? ` in ${property.city}` : ""
    }.`,
    canonicalPath: `/properties/${property.slug}/rooms`,
    ogImage: property.heroImage?.url ?? undefined,
    ogImageAlt: `Accommodation at ${property.name}`,
  });
}

export default async function PropertyRoomsPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;
  const property = await getPublishedPropertyBySlug(propertySlug);

  if (!property) {
    notFound();
  }

  const roomFaqs = property.faqs.filter((f) => f.pageScope === "rooms");

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "/" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Our Properties",
            item: "/properties",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: property.name,
            item: `/properties/${property.slug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: "Rooms",
            item: `/properties/${property.slug}/rooms`,
          },
        ],
      },
      ...(property.rooms.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Accommodations at ${property.name}`,
              itemListElement: property.rooms.map((room, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                item: {
                  "@type": "Apartment",
                  name: room.name,
                  description: room.shortDescription ?? undefined,
                  url: `/properties/${property.slug}/rooms/${room.slug}`,
                  ...(room.heroImage ? { image: room.heroImage.url } : {}),
                  occupancy: {
                    "@type": "QuantitativeValue",
                    maxValue: room.maxGuests,
                    unitText: "guests",
                  },
                },
              })),
            },
          ]
        : []),
    ],
  };

  const template = await getPublishedCmsTemplateForEntity({
    templateType: "property_rooms_template",
    property,
  });

  if (template && template.sections.length > 0) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <CmsPublicPageRenderer data={template} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Photographic Hero */}
      <section className="relative w-full min-h-[42vh] sm:min-h-[46vh] max-h-[500px] flex items-center justify-center overflow-hidden bg-[#14231C]">
        {property.heroImage ? (
          <Image
            src={property.heroImage.url}
            alt={property.heroImage.alt || property.name}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#14231C]/72 via-[#14231C]/50 to-[#14231C]/72"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 text-center pt-20 pb-10">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#E6D4B7] font-medium mb-3">
            {property.name}
          </p>
          <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#F8F5EE] font-normal leading-[1.08] mb-3">
            Rooms &amp; Accommodation
          </h1>
          <p className="font-button text-[15px] sm:text-base text-[#F8F5EE]/90 max-w-2xl mx-auto leading-[1.65]">
            Explore published accommodation categories available at {property.name}.
          </p>
        </div>
      </section>

      {/* Breadcrumb */}
      <div className="bg-[#F8F5EE] border-b border-[#E6D4B7]/55">
        <nav
          aria-label="Breadcrumb"
          className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 py-4"
        >
          <ol className="flex flex-wrap items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
            <li>
              <Link href="/" className="hover:text-[#263E32] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
            </li>
            <li>
              <Link
                href="/properties"
                className="hover:text-[#263E32] transition-colors"
              >
                Our Properties
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
            </li>
            <li>
              <Link
                href={`/properties/${property.slug}`}
                className="hover:text-[#263E32] transition-colors"
              >
                {property.name}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
            </li>
            <li>
              <span aria-current="page" className="font-medium text-[#263E32]">
                Rooms
              </span>
            </li>
          </ol>
        </nav>
      </div>

      {/* Room Showcases */}
      <section className="bg-white py-14 md:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 space-y-16 lg:space-y-24">
          {property.rooms.length === 0 ? (
            <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE] p-10 text-center max-w-xl mx-auto">
              <h2 className="font-display text-3xl text-[#232923] font-normal mb-3">
                No Published Rooms Yet
              </h2>
              <p className="font-button text-[15px] text-[#62685F] leading-[1.7] mb-6">
                Accommodation categories for {property.name} are not currently published. Please enquire directly for stay information.
              </p>
              <PropertyBookingCTA
                propertySlug={property.slug}
                bookingMode={property.bookingMode}
                smoobuBookingUrl={property.smoobuBookingUrl}
              />
            </div>
          ) : (
            property.rooms.map((room, index) => {
              const isEven = index % 2 === 0;
              return (
                <article
                  key={room.id}
                  id={room.slug}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
                >
                  <div
                    className={`lg:col-span-7 ${
                      isEven ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <Link
                      href={`/properties/${property.slug}/rooms/${room.slug}`}
                      className="relative block aspect-[4/3] w-full rounded-[6px] overflow-hidden bg-[#F8F5EE] group"
                    >
                      {room.heroImage ? (
                        <Image
                          src={room.heroImage.url}
                          alt={room.heroImage.alt || room.name}
                          fill
                          loading={index === 0 ? "eager" : "lazy"}
                          sizes="(max-width: 1024px) 100vw, 58vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      ) : null}
                    </Link>
                  </div>

                  <div
                    className={`lg:col-span-5 flex flex-col gap-5 ${
                      isEven ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <h2 className="font-display text-[32px] sm:text-[40px] text-[#232923] font-normal leading-[1.12]">
                      {room.name}
                    </h2>

                    <div className="flex flex-wrap gap-4 py-3 border-y border-[#E6D4B7]/65 font-button text-sm text-[#232923]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                        Sleeps up to {room.maxGuests}
                      </span>
                      {room.bedConfiguration ? (
                        <span className="inline-flex items-center gap-1.5">
                          <BedDouble className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                          {room.bedConfiguration}
                        </span>
                      ) : null}
                    </div>

                    {room.shortDescription ? (
                      <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.72]">
                        {room.shortDescription}
                      </p>
                    ) : null}

                    {room.amenities.length > 0 ? (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {room.amenities.slice(0, 6).map((am) => (
                          <li
                            key={am.id}
                            className="flex items-center gap-2 font-button text-[13px] sm:text-sm text-[#232923]"
                          >
                            <AmenityIcon
                              iconKey={am.iconKey}
                              className="w-4 h-4 text-[#263E32] shrink-0"
                            />
                            <span>{am.name}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
                      <Link
                        href={`/properties/${property.slug}/rooms/${room.slug}`}
                        className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-6 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
                      >
                        <span>View Room Details</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <PropertyBookingCTA
                        propertySlug={property.slug}
                        roomSlug={room.slug}
                        bookingMode={property.bookingMode}
                        smoobuBookingUrl={property.smoobuBookingUrl}
                        roomBookingUrlOverride={room.bookingUrlOverride}
                        label="Enquire Now"
                        variant="outline-dark"
                        className="px-6 py-3.5 text-xs"
                      />
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {roomFaqs.length > 0 ? (
        <section className="bg-[#F8F5EE] py-14 md:py-24">
          <FaqAccordion
            items={roomFaqs}
            idPrefix={`prop-${property.slug}-rooms-faq`}
            eyebrow="APARTMENT QUESTIONS"
            heading="Frequently Asked Questions"
          />
        </section>
      ) : null}
    </div>
  );
}
