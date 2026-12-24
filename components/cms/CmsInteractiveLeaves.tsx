"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ExternalLink, MapPin, Minus, Plus } from "lucide-react";
import type { PropertyEnquiryOption } from "@/lib/contact-enquiry";
import type { PublicPropertyCard } from "@/types/domain";
import { protectBrandNames } from "@/components/global/BrandText";

export interface CmsFaqLeafItem {
  id: string;
  question: string;
  answer: string;
  ctaHref?: string | null;
  ctaLabel?: string | null;
}

export function CmsFaqAccordion({ items }: { items: CmsFaqLeafItem[] }) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  return (
    <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
      {items.map((item) => {
        const isOpen = openFaqId === item.id;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenFaqId((cur) => (cur === item.id ? null : item.id))
                }
                className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-button text-[16px] font-medium text-[#232923]">
                  {protectBrandNames(item.question)}
                </span>
                <span className="text-[#263E32] shrink-0" aria-hidden="true">
                  {isOpen ? (
                    <Minus className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </span>
              </button>
            </h3>
            {isOpen ? (
              <div className="pb-5 pr-8 space-y-2">
                <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                  {protectBrandNames(item.answer)}
                </p>
                {item.ctaHref && item.ctaLabel ? (
                  <Link
                    href={item.ctaHref}
                    className="inline-block font-button text-xs font-medium text-[#263E32] border-b border-[#263E32]/40"
                  >
                    {item.ctaLabel}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function CmsLocationMap({
  address,
  mapsUrl,
}: {
  address: string;
  mapsUrl: string;
}) {
  const [showMap, setShowMap] = useState(false);

  return (
    <div className="rounded-[6px] border border-[#E6D4B7]/70 bg-white p-6 sm:p-8 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="inline-flex items-start gap-2.5 font-button text-sm sm:text-[15px] text-[#232923]">
          <MapPin
            className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
            aria-hidden="true"
          />
          <span>{address}</span>
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#263E32] px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#F8F5EE]"
          >
            Get Directions
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="rounded-[4px] border border-[#263E32]/40 px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#263E32] cursor-pointer"
          >
            {showMap ? "Hide Map" : "Load Map"}
          </button>
        </div>
      </div>
      {showMap ? (
        <div className="w-full h-[300px] overflow-hidden rounded-[4px] border border-[#E6D4B7]/60">
          <iframe
            src="https://maps.google.com/maps?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia&t=&z=15&ie=UTF8&iwloc=&output=embed"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            title="Map showing L'Escale Vanille location"
          />
        </div>
      ) : null}
    </div>
  );
}

const LazyGalleryGrid = dynamic(
  () => import("@/components/gallery/GalleryGrid"),
  {
    loading: () => (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-pulse">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="aspect-[4/3] rounded-[6px] bg-[#E6D4B7]/40"
          />
        ))}
      </div>
    ),
  }
);

export function CmsLazyGalleryGrid(
  props: React.ComponentProps<typeof LazyGalleryGrid>
) {
  return <LazyGalleryGrid {...props} />;
}

const LazyPropertiesDirectory = dynamic(
  () => import("@/components/properties/PropertiesDirectory"),
  {
    loading: () => (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="aspect-[4/3] rounded-[6px] bg-[#E6D4B7]/40"
          />
        ))}
      </div>
    ),
  }
);

export function CmsLazyPropertiesDirectory({
  properties,
}: {
  properties: PublicPropertyCard[];
}) {
  return <LazyPropertiesDirectory properties={properties} />;
}

const LazyContactEnquiryForm = dynamic(
  () => import("@/components/contact/ContactEnquiryForm"),
  {
    loading: () => (
      <div className="py-8 text-center text-sm text-[#62685F]">
        Loading enquiry form…
      </div>
    ),
  }
);

export function CmsLazyContactEnquiryForm({
  initialTodayIso,
  properties,
}: {
  initialTodayIso: string;
  properties?: PropertyEnquiryOption[];
}) {
  return (
    <LazyContactEnquiryForm
      initialTodayIso={initialTodayIso}
      properties={properties}
    />
  );
}
