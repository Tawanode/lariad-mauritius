"use client";

import { useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";

interface AboutLocationMapProps {
  address: string;
  directionsUrl: string;
}

const EMBED_MAP_URL =
  "https://www.google.com/maps?q=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia&output=embed";

export default function AboutLocationMap({
  address,
  directionsUrl,
}: AboutLocationMapProps) {
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  if (isMapLoaded) {
    return (
      <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7]/80 bg-[#F8F5EE]">
        <iframe
          title="Map showing L'Escale Vanille at 2 Aroa Aline, Fa'a'ā, Tahiti"
          src={EMBED_MAP_URL}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-[320px] lg:h-[380px] border-0 block"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E6D4B7]/70 bg-[#F8F5EE]">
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
    <div className="min-h-[300px] lg:min-h-[360px] rounded-[6px] border border-[#E6D4B7]/80 bg-[#F8F5EE] p-6 sm:p-8 flex flex-col items-center justify-center text-center">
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
        500 metres from Tahiti-Faa&apos;a International Airport
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setIsMapLoaded(true)}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
        >
          Load Interactive Map
        </button>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#263E32]/45 hover:border-[#263E32] hover:bg-[#263E32]/6 px-5 py-3 font-button text-xs sm:text-[13px] font-medium uppercase tracking-[0.1em] text-[#263E32] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
