"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BedDouble, MapPin } from "lucide-react";
import type { PublicPropertyCard } from "@/types/domain";
import PropertyBookingCTA from "@/components/public/PropertyBookingCTA";
import { BrandName, protectBrandNames } from "@/components/global/BrandText";
import AmenityIcon from "@/components/public/AmenityIcon";
import { cn } from "@/lib/utils";

interface PropertiesDirectoryProps {
  properties: PublicPropertyCard[];
}

function formatLocation(p: PublicPropertyCard): string {
  return [p.city, p.region].filter(Boolean).join(", ") || "French Polynesia";
}

export default function PropertiesDirectory({
  properties,
}: PropertiesDirectoryProps) {
  const locations = useMemo(() => {
    const set = new Set<string>();
    for (const p of properties) {
      if (p.city) set.add(p.city);
    }
    return Array.from(set).sort();
  }, [properties]);

  // Show location filter only when >= 3 properties span >= 2 locations
  const showLocationFilter = properties.length >= 3 && locations.length >= 2;
  const [selectedCity, setSelectedCity] = useState<string>("all");

  const visibleProperties = useMemo(() => {
    if (!showLocationFilter || selectedCity === "all") return properties;
    return properties.filter((p) => p.city === selectedCity);
  }, [properties, selectedCity, showLocationFilter]);

  if (properties.length === 0) {
    return (
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-10 text-center max-w-xl mx-auto">
        <h2 className="font-display text-3xl text-[#232923] font-normal mb-3">
          Properties Coming Soon
        </h2>
        <p className="font-button text-[15px] text-[#62685F] leading-[1.7] mb-6">
          There are currently no published properties listed. Please contact our team directly for accommodation enquiries.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-7 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
        >
          Contact Us
        </Link>
      </div>
    );
  }

  // Single-property editorial showcase (avoids sparse empty card grid)
  if (properties.length === 1) {
    const property = properties[0];
    const location = formatLocation(property);
    const highlights = property.amenities.slice(0, 6);

    return (
      <article className="bg-white rounded-[6px] border border-[#E6D4B7]/75 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 relative aspect-[4/3] lg:aspect-auto lg:min-h-[460px] bg-[#F8F5EE]">
            {property.heroImage ? (
              <Image
                src={property.heroImage.url}
                alt={property.heroImage.alt || property.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            ) : null}
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-12 flex flex-col justify-center gap-5">
            <div className="flex items-center gap-2 font-button text-xs uppercase tracking-[0.18em] text-[#263E32] font-medium">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{location}</span>
            </div>

            <h2 className="font-display text-[32px] sm:text-[40px] lg:text-[44px] text-[#232923] font-normal leading-[1.1]">
              <BrandName>{property.name}</BrandName>
            </h2>

            {property.shortDescription ? (
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                {protectBrandNames(property.shortDescription)}
              </p>
            ) : null}

            {property.rooms.length > 0 ? (
              <div className="pt-2 border-t border-[#E6D4B7]/60 space-y-2">
                <p className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium">
                  Accommodation Categories
                </p>
                <ul className="space-y-1.5">
                  {property.rooms.map((room) => (
                    <li
                      key={room.id}
                      className="flex items-center gap-2 font-button text-sm text-[#232923]"
                    >
                      <BedDouble
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <Link
                        href={`/properties/${property.slug}/rooms/${room.slug}`}
                        translate="no"
                        className="notranslate hover:text-[#263E32] underline-offset-4 hover:underline transition-colors"
                      >
                        {room.name}
                      </Link>
                      <span className="text-xs text-[#62685F]">
                        (up to {room.maxGuests})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {highlights.length > 0 ? (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-[#E6D4B7]/60">
                {highlights.map((am) => (
                  <li
                    key={am.id}
                    className="flex items-center gap-2 font-button text-[13px] text-[#62685F]"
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

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-3">
              <Link
                href={`/properties/${property.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                <span>Explore Property</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>

              <PropertyBookingCTA
                propertySlug={property.slug}
                bookingMode={property.bookingMode}
                smoobuBookingUrl={property.smoobuBookingUrl}
                smoobuEmbedUrl={property.smoobuEmbedUrl}
                bookingCtaLabel={property.bookingCtaLabel}
                variant="outline-dark"
                className="bg-transparent"
              />
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Multi-property responsive grid (adapts cleanly for 2, 3, or more properties)
  const gridColsClass =
    visibleProperties.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="space-y-8">
      {showLocationFilter ? (
        <div
          role="group"
          aria-label="Filter properties by location"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedCity === "all"}
            onClick={() => setSelectedCity("all")}
            className={cn(
              "rounded-[4px] px-4 py-2 font-button text-xs sm:text-[13px] font-medium transition-colors cursor-pointer",
              selectedCity === "all"
                ? "bg-[#263E32] text-[#F8F5EE]"
                : "border border-[#D9CEB8] text-[#232923] hover:border-[#263E32]"
            )}
          >
            All Locations
          </button>
          {locations.map((city) => (
            <button
              key={city}
              type="button"
              aria-pressed={selectedCity === city}
              onClick={() => setSelectedCity(city)}
              className={cn(
                "rounded-[4px] px-4 py-2 font-button text-xs sm:text-[13px] font-medium transition-colors cursor-pointer",
                selectedCity === city
                  ? "bg-[#263E32] text-[#F8F5EE]"
                  : "border border-[#D9CEB8] text-[#232923] hover:border-[#263E32]"
              )}
            >
              {city}
            </button>
          ))}
        </div>
      ) : null}

      <div className={cn("grid gap-7 lg:gap-8", gridColsClass)}>
        {visibleProperties.map((property) => {
          const location = formatLocation(property);
          const topAmenities = property.amenities.slice(0, 4);

          return (
            <article
              key={property.id}
              className="flex flex-col bg-white rounded-[6px] border border-[#E6D4B7]/75 overflow-hidden"
            >
              <Link
                href={`/properties/${property.slug}`}
                className="relative aspect-[4/3] w-full bg-[#F8F5EE] overflow-hidden group block"
              >
                {property.heroImage ? (
                  <Image
                    src={property.heroImage.url}
                    alt={property.heroImage.alt || property.name}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                ) : null}
              </Link>

              <div className="p-6 sm:p-7 flex flex-col flex-grow gap-4">
                <div className="flex items-center gap-1.5 font-button text-xs uppercase tracking-[0.16em] text-[#263E32] font-medium">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{location}</span>
                </div>

                <h2 className="font-display text-[28px] sm:text-[32px] text-[#232923] font-normal leading-[1.15]">
                  <Link
                    href={`/properties/${property.slug}`}
                    translate="no"
                    className="notranslate hover:text-[#263E32] transition-colors"
                  >
                    {property.name}
                  </Link>
                </h2>

                {property.shortDescription ? (
                  <p className="font-button text-[15px] text-[#62685F] leading-[1.68]">
                    {protectBrandNames(property.shortDescription)}
                  </p>
                ) : null}

                {property.rooms.length > 0 ? (
                  <p className="font-button text-xs sm:text-[13px] text-[#232923] pt-2 border-t border-[#E6D4B7]/55">
                    {property.rooms.map((r) => r.name).join(" · ")}
                  </p>
                ) : null}

                {topAmenities.length > 0 ? (
                  <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {topAmenities.map((am) => (
                      <li
                        key={am.id}
                        className="inline-flex items-center gap-1.5 font-button text-xs text-[#62685F]"
                      >
                        <AmenityIcon
                          iconKey={am.iconKey}
                          className="w-3.5 h-3.5 text-[#263E32] shrink-0"
                        />
                        <span>{am.name}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-auto pt-4 flex flex-col sm:flex-row gap-3">
                  <Link
                    href={`/properties/${property.slug}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors"
                  >
                    <span>Explore Property</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                  <PropertyBookingCTA
                    propertySlug={property.slug}
                    bookingMode={property.bookingMode}
                    smoobuBookingUrl={property.smoobuBookingUrl}
                    smoobuEmbedUrl={property.smoobuEmbedUrl}
                    bookingCtaLabel={property.bookingCtaLabel}
                    variant="outline-dark"
                    className="px-5 py-3 text-xs"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
