import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { gallery } from "@/data/content";
import GalleryGrid, { type GalleryGridItem } from "@/components/gallery/GalleryGrid";
import RoomBookingButton from "@/components/rooms/RoomBookingButton";

interface GalleryContentProps {
  items?: GalleryGridItem[];
  properties?: Array<{ slug: string; name: string }>;
}

export default function GalleryContent({ items, properties }: GalleryContentProps = {}) {
  const displayItems: GalleryGridItem[] = items ?? gallery;

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      {/* Compact Breadcrumb & Text-Only Intro */}
      <section className="pt-24 sm:pt-28 pb-8 md:pb-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
            <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  Gallery
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-[840px] mx-auto text-center">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              FA&apos;A&apos;Ā, TAHITI
            </p>
            <h1 className="font-display text-[36px] min-[390px]:text-[40px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              A Glimpse of L&apos;Escale Vanille
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] font-normal max-w-2xl mx-auto">
              Discover our self-catering apartments, peaceful surroundings and the beauty of Tahiti through our carefully curated photo collection.
            </p>
          </div>
        </div>
      </section>

      {/* Filterable Editorial Gallery & Fullscreen Lightbox */}
      <section
        aria-label="Photo gallery"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 pb-14 md:pb-20"
      >
        <GalleryGrid items={displayItems} properties={properties} />
      </section>

      {/* Compact Accommodation CTA */}
      <section
        aria-labelledby="gallery-cta-heading"
        className="bg-[#F8F5EE] border-t border-[#E6D4B7]/65 py-14 md:py-20"
      >
        <div className="max-w-[720px] mx-auto px-5 sm:px-6 text-center">
          <h2
            id="gallery-cta-heading"
            className="font-display text-[32px] sm:text-[40px] lg:text-[44px] text-[#232923] font-normal leading-[1.12] mb-3"
          >
            Picture Yourself Here
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal mb-7">
            Explore our apartments and find your ideal stay in Tahiti.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-[280px] sm:max-w-none mx-auto">
            <Link
              href="/rooms"
              className="w-full sm:w-auto bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] rounded-[4px] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
            >
              Explore Our Apartments
            </Link>
            <RoomBookingButton
              label="Enquire About Your Stay"
              variant="outline-dark"
              className="w-full sm:w-auto"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
