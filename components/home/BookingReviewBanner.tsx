import { ExternalLink } from "lucide-react";
import { BrandName } from "@/components/global/BrandText";
import type { BookingComReviewConfig } from "@/types/domain";

const DEFAULT_BOOKING_REVIEW: BookingComReviewConfig = {
  rating: 8.2,
  reviewCount: 184,
  listingUrl: "https://www.booking.com/hotel/pf/appartement-f2.en-gb.html",
  enabled: true,
};

export default function BookingReviewBanner({
  locale = "en",
  config,
}: {
  locale?: "en" | "fr";
  config?: BookingComReviewConfig | null;
}) {
  if (config && config.enabled === false) {
    return null;
  }

  const rating = config?.rating ?? DEFAULT_BOOKING_REVIEW.rating;
  const reviewCount = config?.reviewCount ?? DEFAULT_BOOKING_REVIEW.reviewCount;
  const listingUrl = config?.listingUrl ?? DEFAULT_BOOKING_REVIEW.listingUrl;
  const isFr = locale === "fr";

  const formattedScore = isFr
    ? rating.toFixed(1).replace(".", ",")
    : rating.toFixed(1);
  const ratingLabel = isFr ? "Très bien" : "Very good";

  return (
    <section
      aria-label={
        isFr
          ? "Note clients Booking.com de L'Escale Vanille"
          : "Booking.com guest rating for L'Escale Vanille"
      }
      className="w-full bg-[#F8F5EE] border-b border-[#E6D4B7]/75"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1.5">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center rounded-[5px] rounded-bl-none bg-[#003B95] text-white font-button text-sm font-semibold tabular-nums px-2.5 py-1.5 leading-none shrink-0"
          >
            {formattedScore}
          </span>
          <div className="flex flex-col md:flex-row md:items-baseline md:gap-2.5 text-center sm:text-left">
            <p className="font-button text-sm sm:text-[15px] font-semibold text-[#232923] leading-snug">
              {formattedScore}/10 — {ratingLabel}
            </p>
            <span
              aria-hidden="true"
              className="hidden md:inline text-[#62685F]/50"
            >
              ·
            </span>
            <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-snug">
              {isFr ? (
                <>
                  D&apos;après {reviewCount} avis clients sur{" "}
                  <BrandName className="font-medium text-[#232923]">
                    Booking.com
                  </BrandName>
                </>
              ) : (
                <>
                  Based on {reviewCount} guest reviews on{" "}
                  <BrandName className="font-medium text-[#232923]">
                    Booking.com
                  </BrandName>
                </>
              )}
            </p>
          </div>
        </div>

        <a
          href={listingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-medium text-[#263E32] hover:text-[#1C2F26] hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]/70 rounded-xs"
        >
          <span>
            {isFr ? "Voir sur " : "View on "}
            <BrandName>Booking.com</BrandName>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}