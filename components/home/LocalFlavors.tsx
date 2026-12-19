"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Clock, ArrowRight, ExternalLink, Car, Plane } from "lucide-react";
import { experiences, propertyDetails } from "@/data/content";

export default function LocalFlavors() {
  const [showMap, setShowMap] = useState(false);
  const featuredDestinations = experiences.slice(0, 3);

  return (
    <section
      aria-labelledby="location-heading"
      className="bg-white py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
            AROUND FA&apos;A&apos;Ā &amp; PAPEETE
          </p>
          <h2
            id="location-heading"
            className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-4"
          >
            Stay Near Tahiti Airport &amp; Explore Papeete
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
            Located in a quiet residential neighbourhood of Fa&apos;a&apos;ā just 500 metres from Tahiti-Faa&apos;a International Airport, L&apos;Escale Vanille makes overnight transit stays effortless while keeping Papeete&apos;s waterfront and markets within a short drive.
          </p>
        </div>

        {/* 3-Column Destination Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
          {featuredDestinations.map((destination) => (
            <article key={destination.id} className="group flex flex-col">
              <div className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#F8F5EE] mb-4">
                <Image
                  src={destination.image}
                  alt={
                    destination.type
                      ? `${destination.title} — ${destination.type} near L'Escale Vanille in Tahiti`
                      : `${destination.title} near L'Escale Vanille in Tahiti`
                  }
                  fill
                  loading="lazy"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 font-button text-xs font-medium text-[#263E32] bg-[#E6D4B7]/40 px-2.5 py-1 rounded-[4px]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {destination.distance}
                </span>
                {destination.type ? (
                  <span className="font-button text-xs text-[#62685F]">
                    {destination.type}
                  </span>
                ) : null}
              </div>

              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal leading-[1.2] mb-2">
                {destination.title}
              </h3>

              <p className="font-button text-[15px] text-[#62685F] leading-[1.65] font-normal mb-4">
                {destination.description}
              </p>

              <div className="mt-auto">
                <Link
                  href="/experiences"
                  className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Explore Island Experiences
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Compact Arrival & Directions Area */}
        <div className="mt-10 md:mt-14 bg-[#F8F5EE] rounded-[6px] border border-[#E6D4B7]/65 p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            <div className="lg:col-span-7 space-y-3">
              <h3 className="font-display text-[26px] sm:text-[30px] text-[#232923] font-normal leading-tight">
                Arrival &amp; Directions
              </h3>
              <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                <strong className="font-medium text-[#232923]">Address:</strong>{" "}
                {propertyDetails.address}
              </p>
              <ul className="space-y-2 font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.65]">
                <li className="flex items-start gap-2.5">
                  <Plane
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>
                    500 m (about a 7-minute walk) from Tahiti-Faa&apos;a International Airport, with airport shuttle service available.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Car
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>
                    Free private on-site parking, bicycle parking, and car or scooter rental assistance from hosts Francky and Tevahine. Check-in and check-out are flexible on request.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row flex-wrap gap-3 lg:justify-end">
              <a
                href={propertyDetails.googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] rounded-[4px] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Get Directions
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => setShowMap((prev) => !prev)}
                aria-expanded={showMap}
                aria-controls="homepage-location-map"
                className="border border-[#263E32]/40 hover:border-[#263E32] text-[#263E32] bg-white hover:bg-[#E6D4B7]/25 rounded-[4px] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                {showMap ? "Hide Map" : "View Map"}
              </button>
            </div>
          </div>

          {showMap && (
            <div
              id="homepage-location-map"
              className="mt-6 w-full h-[280px] rounded-[4px] overflow-hidden border border-[#E6D4B7]/70 bg-white"
            >
              <iframe
                src="https://maps.google.com/maps?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia&t=&z=15&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                title="Map showing L'Escale Vanille at 2 Aroa Aline, Fa'a'ā, Tahiti"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
