import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Users,
} from "lucide-react";
import type { PublicPropertyDetail } from "@/types/domain";
import AmenityIcon from "@/components/public/AmenityIcon";
import PropertyBookingCTA from "@/components/public/PropertyBookingCTA";
import { BrandName, protectBrandNames } from "@/components/global/BrandText";
import FaqAccordion from "@/components/public/FaqAccordion";
import GalleryGrid from "@/components/gallery/GalleryGrid";

interface PropertyDetailViewProps {
  property: PublicPropertyDetail;
}

export default function PropertyDetailView({
  property,
}: PropertyDetailViewProps) {
  const fullAddress = [
    property.addressLine,
    [property.postalCode, property.city].filter(Boolean).join(" "),
    property.region,
  ]
    .filter(Boolean)
    .join(", ");

  const propertyFaqs = property.faqs.filter(
    (f) => f.pageScope === "home" || f.pageScope === "contact"
  );

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      {/* 1. Property Hero (Full-Bleed Photographic Hero with Dark Navbar Contrast) */}
      <section className="relative w-full min-h-[46vh] sm:min-h-[52vh] max-h-[600px] flex items-center justify-center overflow-hidden bg-[#14231C]">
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
          className="absolute inset-0 bg-gradient-to-b from-[#14231C]/70 via-[#14231C]/45 to-[#14231C]/72"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 text-center pt-20 pb-12">
          <p className="font-button text-xs uppercase tracking-[0.24em] text-[#E6D4B7] font-medium mb-3">
            {[property.city, property.region].filter(Boolean).join(" · ") ||
              "FRENCH POLYNESIA"}
          </p>
          <h1 className="font-display text-[38px] sm:text-[52px] lg:text-[64px] text-[#F8F5EE] font-normal leading-[1.06] tracking-[-0.01em] mb-4">
            <BrandName>{property.name}</BrandName>
          </h1>
          {property.shortDescription ? (
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#F8F5EE]/90 leading-[1.65] max-w-2xl mx-auto mb-7">
              {protectBrandNames(property.shortDescription)}
            </p>
          ) : null}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <PropertyBookingCTA
              propertySlug={property.slug}
              bookingMode={property.bookingMode}
              smoobuBookingUrl={property.smoobuBookingUrl}
              smoobuEmbedUrl={property.smoobuEmbedUrl}
              bookingCtaLabel={property.bookingCtaLabel}
              variant="vanilla"
            />
            {property.rooms.length > 0 ? (
              <Link
                href={`/properties/${property.slug}/rooms`}
                className="inline-flex items-center justify-center rounded-[4px] border border-[#E6D4B7]/75 hover:border-[#E6D4B7] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] hover:bg-[#F8F5EE]/10 transition-colors"
              >
                Explore Rooms
              </Link>
            ) : null}
          </div>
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
              <span aria-current="page" className="font-medium text-[#263E32]">
                <BrandName>{property.name}</BrandName>
              </span>
            </li>
          </ol>
        </nav>
      </div>

      {/* 2. Introduction */}
      {property.fullDescription ? (
        <section className="bg-[#F8F5EE] py-14 md:py-20">
          <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8 text-center">
            <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              WELCOME
            </p>
            <h2 className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-5">
              About <BrandName>{property.name}</BrandName>
            </h2>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.8]">
              {protectBrandNames(property.fullDescription)}
            </p>
            {property.licenceNumber ? (
              <p className="font-button text-xs text-[#62685F] mt-5">
                Licence: {property.licenceNumber}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 3. Accommodation Overview */}
      {property.rooms.length > 0 ? (
        <section
          aria-labelledby="property-rooms-heading"
          className="bg-white py-14 md:py-24"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 md:mb-14">
              <div>
                <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                  ACCOMMODATION
                </p>
                <h2
                  id="property-rooms-heading"
                  className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
                >
                  Rooms at <BrandName>{property.name}</BrandName>
                </h2>
              </div>
              <Link
                href={`/properties/${property.slug}/rooms`}
                className="font-button text-sm font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-1 inline-flex items-center gap-1.5 self-start md:self-auto"
              >
                <span>View All Rooms</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
              {property.rooms.map((room) => (
                <article
                  key={room.id}
                  className="flex flex-col bg-[#F8F5EE] rounded-[6px] border border-[#E6D4B7]/65 overflow-hidden"
                >
                  <Link
                    href={`/properties/${property.slug}/rooms/${room.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden group block bg-[#E6D4B7]/30"
                  >
                    {room.heroImage ? (
                      <Image
                        src={room.heroImage.url}
                        alt={room.heroImage.alt || room.name}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    ) : null}
                  </Link>
                  <div className="p-6 sm:p-7 flex flex-col flex-grow gap-4">
                    <h3 className="font-display text-[26px] sm:text-[32px] text-[#232923] font-normal leading-[1.15]">
                      <Link
                        href={`/properties/${property.slug}/rooms/${room.slug}`}
                        translate="no"
                        className="notranslate hover:text-[#263E32] transition-colors"
                      >
                        {room.name}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap gap-4 font-button text-xs sm:text-sm text-[#232923]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                        Up to {room.maxGuests}{" "}
                        {room.maxGuests === 1 ? "Guest" : "Guests"}
                      </span>
                      {room.bedConfiguration ? (
                        <span className="inline-flex items-center gap-1.5">
                          <BedDouble className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                          {room.bedConfiguration}
                        </span>
                      ) : null}
                    </div>
                    {room.shortDescription ? (
                      <p className="font-button text-[15px] text-[#62685F] leading-[1.68]">
                        {room.shortDescription}
                      </p>
                    ) : null}
                    <div className="mt-auto pt-3 flex flex-col sm:flex-row gap-3">
                      <Link
                        href={`/properties/${property.slug}/rooms/${room.slug}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
                      >
                        <span>Room Details</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <PropertyBookingCTA
                        propertySlug={property.slug}
                        roomSlug={room.slug}
                        bookingMode={property.bookingMode}
                        smoobuBookingUrl={property.smoobuBookingUrl}
                        smoobuEmbedUrl={property.smoobuEmbedUrl}
                        roomBookingUrlOverride={room.bookingUrlOverride}
                        verifiedSmoobuApartmentId={room.verifiedSmoobuApartmentId}
                        variant="outline-dark"
                        className="px-5 py-3 text-xs"
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. Property Amenities */}
      {property.amenities.length > 0 ? (
        <section
          aria-labelledby="property-amenities-heading"
          className="bg-[#F8F5EE] py-14 md:py-20"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                FACILITIES &amp; COMFORTS
              </p>
              <h2
                id="property-amenities-heading"
                className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12]"
              >
                Verified Property Amenities
              </h2>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {property.amenities.map((amenity) => (
                <li
                  key={amenity.id}
                  className="flex items-center gap-3.5 rounded-[6px] border border-[#E6D4B7]/75 bg-white px-5 py-4"
                >
                  <AmenityIcon
                    iconKey={amenity.iconKey}
                    className="w-5 h-5 text-[#263E32] shrink-0"
                  />
                  <span className="font-button text-[14px] sm:text-[15px] text-[#232923] font-medium">
                    {amenity.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 5. Property Gallery */}
      {property.gallery.length > 0 ? (
        <section
          aria-labelledby="property-gallery-heading"
          className="bg-white py-14 md:py-24"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                PHOTOGRAPHS
              </p>
              <h2
                id="property-gallery-heading"
                className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12]"
              >
                Inside {property.name}
              </h2>
            </div>
            <GalleryGrid
              items={property.gallery.map((g) => ({
                id: g.id,
                src: g.src,
                alt: g.alt,
                caption: g.caption,
                category: g.categoryName,
                featured: g.featured,
              }))}
            />
          </div>
        </section>
      ) : null}

      {/* 6. Location & Nearby Experiences */}
      {(fullAddress || property.experiences.length > 0) ? (
        <section
          aria-labelledby="property-location-heading"
          className="bg-[#F8F5EE] py-14 md:py-24"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                LOCATION &amp; SURROUNDINGS
              </p>
              <h2
                id="property-location-heading"
                className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
              >
                Discover What&apos;s Nearby
              </h2>
              {fullAddress ? (
                <p className="font-button text-[15px] text-[#62685F] inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#263E32] shrink-0" aria-hidden="true" />
                  <span>{fullAddress}</span>
                </p>
              ) : null}
            </div>

            {property.experiences.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 mb-10">
                {property.experiences.map((exp) => (
                  <article key={exp.id} className="flex flex-col bg-white rounded-[6px] border border-[#E6D4B7]/70 overflow-hidden">
                    {exp.image ? (
                      <div className="relative aspect-[4/3] w-full bg-[#F8F5EE]">
                        <Image
                          src={exp.image.url}
                          alt={exp.image.alt || exp.title}
                          fill
                          loading="lazy"
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="p-5 flex flex-col gap-2">
                      {(exp.distanceLabel || exp.travelTimeLabel) ? (
                        <span className="inline-flex items-center gap-1.5 font-button text-xs font-medium text-[#263E32]">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {[exp.distanceLabel, exp.travelTimeLabel]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : null}
                      <h3 className="font-display text-[24px] text-[#232923] font-normal leading-tight">
                        {exp.title}
                      </h3>
                      {exp.description ? (
                        <p className="font-button text-sm text-[#62685F] leading-[1.65]">
                          {exp.description}
                        </p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            ) : null}

            {property.googleMapsUrl ? (
              <div className="text-center">
                <a
                  href={property.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Get Directions</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 7. Property Policies */}
      {property.policies.length > 0 ? (
        <section
          aria-labelledby="property-policies-heading"
          className="bg-white py-14 md:py-20"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                STAY INFORMATION
              </p>
              <h2
                id="property-policies-heading"
                className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12]"
              >
                Policies &amp; House Rules
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {property.policies.map((pol) => (
                <div
                  key={pol.id}
                  className="rounded-[6px] border border-[#E6D4B7]/75 bg-[#F8F5EE]/60 p-6 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5 text-[#263E32]">
                    <AmenityIcon iconKey={pol.iconKey} className="w-5 h-5 shrink-0" />
                    <h3 className="font-display text-[22px] text-[#232923] font-normal">
                      {pol.title}
                    </h3>
                  </div>
                  <p className="font-button text-[14px] text-[#62685F] leading-[1.68]">
                    {pol.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 8. Relevant FAQs */}
      {propertyFaqs.length > 0 ? (
        <section className="bg-[#F8F5EE] py-14 md:py-24">
          <FaqAccordion
            items={propertyFaqs}
            idPrefix={`prop-${property.slug}-faq`}
            eyebrow="HELP & DETAILS"
            heading={`Frequently Asked Questions`}
            description={`Essential details for planning your stay at ${property.name}.`}
          />
        </section>
      ) : null}

      {/* 9. Final Enquiry CTA */}
      <section className="bg-[#263E32] text-[#F8F5EE] py-14 md:py-20">
        <div className="max-w-2xl mx-auto px-5 sm:px-6 text-center space-y-5">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#E6D4B7] font-medium">
            DIRECT RESERVATIONS
          </p>
          <h2 className="font-display text-[32px] sm:text-[42px] lg:text-[48px] font-normal leading-[1.12]">
            Plan Your Stay at <BrandName>{property.name}</BrandName>
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#F8F5EE]/85 leading-[1.7]">
            Reach out directly for availability, arrival coordination, and stay enquiries.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <PropertyBookingCTA
              propertySlug={property.slug}
              bookingMode={property.bookingMode}
              smoobuBookingUrl={property.smoobuBookingUrl}
              smoobuEmbedUrl={property.smoobuEmbedUrl}
              bookingCtaLabel={property.bookingCtaLabel}
              variant="vanilla"
            />
            {property.phone ? (
              <a
                href={`tel:${property.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center justify-center rounded-[4px] border border-[#E6D4B7]/70 hover:border-[#E6D4B7] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] hover:bg-[#F8F5EE]/10 transition-colors"
              >
                {property.phone}
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
