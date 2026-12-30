import { Star } from "lucide-react";
import { reviews, propertyDetails } from "@/data/content";

export default function GuestReviews() {
  return (
    <section
      aria-labelledby="reviews-heading"
      className="bg-white py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
            GUEST FEEDBACK
          </p>
          <h2
            id="reviews-heading"
            className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-4"
          >
            What Our Guests Say
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
            {propertyDetails.rating}.
          </p>
        </div>

        {/* 3-Column Balanced Review Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {reviews.map((review) => (
            <article
              key={review.name}
              className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div
                  className="flex items-center gap-1 mb-4"
                  role="img"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {[...Array(review.rating)].map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-4 h-4 fill-[#263E32] text-[#263E32]"
                      aria-hidden="true"
                      focusable="false"
                    />
                  ))}
                </div>

                <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal leading-snug mb-3">
                  {review.name}
                </h3>

                <p className="font-button text-[15px] text-[#62685F] leading-[1.7] font-normal">
                  &ldquo;{review.text}&rdquo;
                </p>
              </div>

              <div className="pt-5 mt-6 border-t border-[#E6D4B7]/60 flex flex-wrap items-center justify-between gap-2">
                <span className="font-button text-xs font-medium text-[#232923]">
                  {review.location}
                </span>
                <span className="font-button text-xs font-medium text-[#263E32] bg-[#E6D4B7]/45 px-2.5 py-1 rounded-[4px]">
                  {review.score}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
