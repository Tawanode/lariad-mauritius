import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowRight, BedDouble, ChevronRight, MapPin, Maximize2, Users } from "lucide-react";
import {
  getPublishedPropertyBySlug,
  getPublishedRoomBySlug,
  getPublishedSlugRedirect,
} from "@/lib/repositories";
import { getPublishedCmsTemplateForEntity } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import RoomGallery from "@/components/rooms/RoomGallery";
import PropertyBookingCTA from "@/components/public/PropertyBookingCTA";
import AmenityIcon from "@/components/public/AmenityIcon";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ propertySlug: string; roomSlug: string }>;
}): Promise<Metadata> {
  const { propertySlug, roomSlug } = await params;
  const detail = await getPublishedRoomBySlug(propertySlug, roomSlug);

  if (!detail) {
    return buildPageMetadata({
      title: "Room Not Found | L'Escale Vanille",
      description: "The requested accommodation could not be found.",
      canonicalPath: `/properties/${propertySlug}/rooms/${roomSlug}`,
      noindex: true,
    });
  }

  return buildPageMetadata({
    title:
      detail.seo?.title ?? `${detail.room.name} | ${detail.property.name}`,
    description:
      detail.seo?.description ??
      detail.room.shortDescription ??
      `${detail.room.name} at ${detail.property.name}.`,
    canonicalPath:
      detail.seo?.canonicalPath ??
      `/properties/${detail.property.slug}/rooms/${detail.room.slug}`,
    ogImage: detail.seo?.ogImageUrl ?? detail.room.heroImage?.url ?? undefined,
    ogImageAlt: detail.seo?.ogImageAlt ?? detail.room.name,
    noindex: detail.seo?.noindex ?? false,
  });
}

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ propertySlug: string; roomSlug: string }>;
}) {
  const { propertySlug, roomSlug } = await params;
  const detail = await getPublishedRoomBySlug(propertySlug, roomSlug);

  if (!detail) {
    const redirectMatch = await getPublishedSlugRedirect(
      `/properties/${propertySlug}/rooms/${roomSlug}`
    );
    if (redirectMatch) {
      permanentRedirect(redirectMatch.destinationPath);
    }
    notFound();
  }

  const { property, room, gallery, siblingRooms } = detail;
  const locationLabel = [property.addressLine, property.city, property.region]
    .filter(Boolean)
    .join(", ");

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
          {
            "@type": "ListItem",
            position: 5,
            name: room.name,
            item: `/properties/${property.slug}/rooms/${room.slug}`,
          },
        ],
      },
      {
        "@type": "Apartment",
        name: room.name,
        description: room.fullDescription ?? room.shortDescription ?? undefined,
        ...(room.heroImage ? { image: room.heroImage.url } : {}),
        occupancy: {
          "@type": "QuantitativeValue",
          maxValue: room.maxGuests,
          unitText: "guests",
        },
        ...(room.amenities.length > 0
          ? {
              amenityFeature: room.amenities.map((a) => ({
                "@type": "LocationFeatureSpecification",
                name: a.name,
                value: true,
              })),
            }
          : {}),
      },
    ],
  };

  const fullProperty = await getPublishedPropertyBySlug(propertySlug);
  const template = await getPublishedCmsTemplateForEntity({
    templateType: "room_detail_template",
    property: fullProperty,
    room,
    roomGallery: gallery,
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

      {/* Intro & Breadcrumb (Light Ivory Header Variant) */}
      <section className="pt-24 sm:pt-28 pb-10 md:pb-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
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
                <Link
                  href={`/properties/${property.slug}/rooms`}
                  className="hover:text-[#263E32] transition-colors"
                >
                  Rooms
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  {room.name}
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              {property.name}
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[58px] text-[#232923] font-normal leading-[1.08] mb-4">
              {room.name}
            </h1>
            {room.shortDescription ? (
              <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.72]">
                {room.shortDescription}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Main Content: Gallery + Specifications + Enquiry CTA */}
      <section className="bg-white py-12 md:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Room Gallery */}
            <div className="lg:col-span-7">
              {gallery.length > 0 ? (
                <RoomGallery
                  roomName={room.name}
                  images={gallery.map((g) => ({
                    src: g.url,
                    alt: g.alt || room.name,
                    caption: g.caption ?? null,
                  }))}
                />
              ) : null}
            </div>

            {/* Right: Key Specs & CTA */}
            <aside className="lg:col-span-5 rounded-[6px] border border-[#E6D4B7]/80 bg-[#F8F5EE] p-6 sm:p-8 space-y-6">
              <div>
                <p className="font-button text-xs uppercase tracking-[0.18em] text-[#263E32] font-medium mb-2">
                  Key Details
                </p>
                <dl className="divide-y divide-[#E6D4B7]/65 font-button text-sm">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="text-[#62685F] inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                      Maximum Occupancy
                    </dt>
                    <dd className="font-medium text-[#232923]">
                      Up to {room.maxGuests}{" "}
                      {room.maxGuests === 1 ? "Guest" : "Guests"}
                    </dd>
                  </div>
                  {room.bedConfiguration ? (
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-[#62685F] inline-flex items-center gap-2">
                        <BedDouble className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                        Sleeping Layout
                      </dt>
                      <dd className="font-medium text-[#232923] text-right">
                        {room.bedConfiguration}
                      </dd>
                    </div>
                  ) : null}
                  {room.sizeSqm ? (
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-[#62685F] inline-flex items-center gap-2">
                        <Maximize2 className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                        Floor Area
                      </dt>
                      <dd className="font-medium text-[#232923]">
                        {room.sizeSqm} m²
                      </dd>
                    </div>
                  ) : null}
                  {property.checkInPolicy ? (
                    <div className="py-3 flex items-center justify-between gap-4">
                      <dt className="text-[#62685F]">Check-in / Out</dt>
                      <dd className="font-medium text-[#232923] text-right">
                        {property.checkInPolicy}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>

              <div className="space-y-3">
                <PropertyBookingCTA
                  propertySlug={property.slug}
                  roomSlug={room.slug}
                  bookingMode={property.bookingMode}
                  smoobuBookingUrl={property.smoobuBookingUrl}
                  smoobuEmbedUrl={property.smoobuEmbedUrl}
                  roomBookingUrlOverride={room.bookingUrlOverride}
                  verifiedSmoobuApartmentId={room.verifiedSmoobuApartmentId}
                  className="w-full"
                />
                <p className="font-button text-xs text-[#62685F] leading-[1.6] text-center">
                  Enquiries are handled directly with {property.name}. Sending an enquiry does not confirm a reservation.
                </p>
              </div>

              {locationLabel ? (
                <div className="pt-4 border-t border-[#E6D4B7]/65 flex items-start gap-2 font-button text-xs text-[#62685F]">
                  <MapPin className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{locationLabel}</span>
                </div>
              ) : null}
            </aside>
          </div>

          {/* Full Description & Detailed Amenities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 mt-14 pt-12 border-t border-[#E6D4B7]/65">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-[28px] sm:text-[36px] text-[#232923] font-normal">
                About This Accommodation
              </h2>
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.8]">
                {room.fullDescription ?? room.shortDescription}
              </p>
            </div>

            {room.amenities.length > 0 ? (
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-[28px] sm:text-[36px] text-[#232923] font-normal">
                  Room Amenities
                </h2>
                <ul className="space-y-2.5">
                  {room.amenities.map((am) => (
                    <li
                      key={am.id}
                      className="flex items-center gap-3 font-button text-[15px] text-[#232923]"
                    >
                      <AmenityIcon
                        iconKey={am.iconKey}
                        className="w-4 h-4 text-[#263E32] shrink-0"
                      />
                      <span>{am.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Property Facilities */}
      {property.amenities.length > 0 ? (
        <section className="bg-[#F8F5EE] py-14 md:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <h2 className="font-display text-[28px] sm:text-[36px] text-[#232923] font-normal mb-8 text-center">
              Shared Property Facilities at {property.name}
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {property.amenities.map((am) => (
                <li
                  key={am.id}
                  className="flex items-center gap-3 rounded-[6px] border border-[#E6D4B7]/75 bg-white px-5 py-3.5"
                >
                  <AmenityIcon
                    iconKey={am.iconKey}
                    className="w-4 h-4 text-[#263E32] shrink-0"
                  />
                  <span className="font-button text-sm text-[#232923]">
                    {am.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Other Published Accommodations at Same Property */}
      {siblingRooms.length > 0 ? (
        <section className="bg-white py-14 md:py-20 border-t border-[#E6D4B7]/55">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <h2 className="font-display text-[28px] sm:text-[38px] text-[#232923] font-normal mb-8">
              Other Accommodations at {property.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {siblingRooms.map((other) => (
                <article
                  key={other.id}
                  className="flex flex-col sm:flex-row bg-[#F8F5EE] rounded-[6px] border border-[#E6D4B7]/70 overflow-hidden"
                >
                  {other.heroImage ? (
                    <div className="relative sm:w-48 aspect-[4/3] sm:aspect-auto shrink-0 bg-[#E6D4B7]/30">
                      <Image
                        src={other.heroImage.url}
                        alt={other.heroImage.alt || other.name}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, 192px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="p-5 flex flex-col justify-center gap-2.5">
                    <h3 className="font-display text-[24px] text-[#232923] font-normal">
                      {other.name}
                    </h3>
                    <p className="font-button text-xs text-[#62685F]">
                      Up to {other.maxGuests} guests
                      {other.bedConfiguration
                        ? ` · ${other.bedConfiguration}`
                        : ""}
                    </p>
                    <Link
                      href={`/properties/${property.slug}/rooms/${other.slug}`}
                      className="font-button text-xs font-semibold uppercase tracking-[0.14em] text-[#263E32] inline-flex items-center gap-1.5 hover:underline mt-1"
                    >
                      <span>View Room</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
