"use client";

import { useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";

interface ContactLocationMapProps {
  address: string;
  directionsUrl: string;
}

const VERIFIED_PLACE_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3803.8160213379333!2d-149.6113579!3d-17.563943899999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x769a310023e459b3%3A0x9cb5c7629da0e2de!2sL'Escale%20Vanille%20-%20500m%20de%20l'a%C3%A9roport!5e0!3m2!1sen!2sin!4v1796788936854!5m2!1sen!2sin";

export default function ContactLocationMap({
  address,
  directionsUrl,
}: ContactLocationMapProps) {
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  if (isMapLoaded) {
    return (
      <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7]/85 bg-white">
        <div className="relative w-full h-[260px] sm:h-[340px] lg:h-[380px]">
          <iframe
            title="L'Escale Vanille - 500m de l'aéroport location map in Fa'a'ā, Tahiti"
            src={VERIFIED_PLACE_EMBED_URL}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0 block"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E6D4B7]/70 bg-white">
          <p className="font-button text-xs sm:text-[13px] text-[#62685F]">
            {address}
          </p>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-medium text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] rounded-[6px] border border-[#E6D4B7]/85 bg-white p-6 sm:p-8 flex flex-col items-center justify-center text-center">
      <MapPin
        className="w-8 h-8 text-[#263E32] mb-4"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <p className="font-button text-xs uppercase tracking-[0.2em] text-[#263E32] font-medium mb-2">
        FA&apos;A&apos;Ā, TAHITI
      </p>
      <p className="font-display text-[24px] sm:text-[28px] text-[#232923] font-normal leading-[1.2] mb-2">
        {address}
      </p>
      <p className="font-button text-sm text-[#62685F] leading-[1.6] max-w-sm mb-6">
        Interactive Google Map loads only when requested to keep this page fast.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setIsMapLoaded(true)}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
        >
          Load Interactive Map
        </button>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#263E32]/45 hover:border-[#263E32] hover:bg-[#263E32]/6 px-5 py-3 font-button text-xs sm:text-[13px] font-medium uppercase tracking-[0.1em] text-[#263E32] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
