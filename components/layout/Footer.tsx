"use client";

import Link from "next/link";
import { Palmtree, MapPin, Phone, MessageCircle, ExternalLink } from "lucide-react";
import { useBookingModal } from "@/components/global/BookingContext";
import { propertyDetails } from "@/data/content";

export default function Footer() {
  const { openBookingModal } = useBookingModal();

  return (
    <footer className="bg-[#263E32] text-[#F8F5EE] py-14 md:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Column 1: Property Identity */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded"
            >
              <Palmtree className="w-6 h-6 text-[#E6D4B7] shrink-0" aria-hidden="true" />
              <span className="font-display text-2xl font-medium tracking-[0.02em] text-[#F8F5EE]">
                L&apos;Escale Vanille
              </span>
            </Link>
            <p className="font-button text-sm text-[#F8F5EE]/80 leading-[1.68] max-w-xs">
              Self-catering holiday apartments in Fa&apos;a&apos;ā, Tahiti &mdash; 500 metres from Tahiti-Faa&apos;a International Airport.
            </p>
            <p className="font-button text-xs text-[#E6D4B7]/90">
              {propertyDetails.propertyType}
            </p>
          </div>

          {/* Column 2: Explore */}
          <nav aria-label="Footer navigation">
            <h3 className="font-display text-xl font-medium text-[#E6D4B7] mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 font-button text-sm text-[#F8F5EE]/85">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/rooms"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Rooms &amp; Accommodation
                </Link>
              </li>
              <li>
                <Link
                  href="/experiences"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Island Experiences
                </Link>
              </li>
              <li>
                <Link
                  href="/gallery"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Gallery
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </nav>

          {/* Column 3: Location & Contact */}
          <div>
            <h3 className="font-display text-xl font-medium text-[#E6D4B7] mb-4">
              Location &amp; Contact
            </h3>
            <address className="not-italic space-y-3.5 font-button text-sm text-[#F8F5EE]/85">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E6D4B7] shrink-0 mt-1" aria-hidden="true" />
                <span className="leading-relaxed">
                  {propertyDetails.name}
                  <br />
                  {propertyDetails.shortAddress}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E6D4B7] shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${propertyDetails.phoneRaw}`}
                  className="hover:text-[#E6D4B7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  {propertyDetails.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#E6D4B7] shrink-0" aria-hidden="true" />
                <a
                  href={propertyDetails.whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E6D4B7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  WhatsApp: {propertyDetails.phone}
                </a>
              </div>
              <div>
                <a
                  href={propertyDetails.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E6D4B7] hover:underline inline-flex items-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  Get Directions
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </address>
          </div>

          {/* Column 4: Reservations */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-medium text-[#E6D4B7]">
              Reservations
            </h3>
            <p className="font-button text-sm text-[#F8F5EE]/80 leading-[1.68]">
              Enquire directly with hosts Francky and Tevahine for flexible check-in and apartment availability in Fa&apos;a&apos;ā.
            </p>
            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={openBookingModal}
                className="w-full bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] rounded-[4px] py-3 px-5 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
              >
                Check Availability
              </button>
              <Link
                href="/contact"
                className="text-center font-button text-xs font-medium text-[#E6D4B7] hover:underline py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
              >
                Contact &amp; Policies
              </Link>
            </div>
            <p className="font-button text-xs text-[#F8F5EE]/65">
              Languages spoken: {propertyDetails.languages}
            </p>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="mt-12 pt-6 border-t border-[#E6D4B7]/15 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-button text-[#F8F5EE]/70">
          <p>
            &copy; {new Date().getFullYear()} {propertyDetails.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-6">
            <Link href="/about" className="hover:text-[#E6D4B7] transition-colors">
              About
            </Link>
            <Link href="/rooms" className="hover:text-[#E6D4B7] transition-colors">
              Accommodation
            </Link>
            <Link href="/experiences" className="hover:text-[#E6D4B7] transition-colors">
              Experiences
            </Link>
            <Link href="/contact" className="hover:text-[#E6D4B7] transition-colors">
              Contact &amp; Policies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
