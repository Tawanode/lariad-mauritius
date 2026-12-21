"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { gallery } from "@/data/content";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLenis } from "@/components/global/LenisProvider";

export default function PropertyGallery() {
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);
  const lenis = useLenis();

  // Curated 5 photos from the existing gallery data that do not repeat the hero photograph
  const featuredPhotos = [
    gallery[10], // vaima_shopping.webp
    gallery[3],  // lescale-vanille-private-bathroom.webp
    gallery[1],  // lescale-vanille-studio-bedroom.webp
    gallery[2],  // lescale-vanille-one-bedroom-apartment.webp
    gallery[11], // fautaua_waterfall.webp
  ].filter(Boolean);

  const primaryPhoto = featuredPhotos[0];
  const supportingPhotos = featuredPhotos.slice(1, 5);

  if (!primaryPhoto) return null;

  return (
    <section
      aria-labelledby="gallery-preview-heading"
      className="bg-[#F8F5EE] py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-5">
          <div className="max-w-2xl">
            <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              GALLERY
            </p>
            <h2
              id="gallery-preview-heading"
              className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              A Glimpse of L&apos;Escale Vanille
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Explore our sunlit apartments, private bathrooms, garden seating, and everyday surroundings in Fa&apos;a&apos;ā.
            </p>
          </div>
          <Link
            href="/gallery"
            className="group font-button text-sm font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-1 inline-flex items-center gap-2 transition-colors shrink-0 self-start md:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
          >
            View Full Gallery
            <ArrowRight
              className="w-4 h-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Editorial Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* Primary Landscape Image */}
          <div className="col-span-2 lg:col-span-7">
            <button
              type="button"
              onClick={() =>
                setSelectedImage({
                  src: primaryPhoto.src,
                  alt: primaryPhoto.alt,
                })
              }
              aria-label={`View larger photo: ${primaryPhoto.alt}`}
              className="group relative block w-full aspect-[16/10] lg:h-full lg:min-h-[380px] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
            >
              <Image
                src={primaryPhoto.src}
                alt={primaryPhoto.alt}
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </button>
          </div>

          {/* Four Supporting Images */}
          <div className="col-span-2 lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
            {supportingPhotos.map((photo) => (
              <button
                key={photo.src}
                type="button"
                onClick={() =>
                  setSelectedImage({ src: photo.src, alt: photo.alt })
                }
                aria-label={`View larger photo: ${photo.alt}`}
                className="group relative block w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 50vw, 22vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox reusing existing Dialog component */}
      <Dialog
        open={!!selectedImage}
        onOpenChange={(open) => {
          if (open) {
            lenis?.stop();
          } else {
            lenis?.start();
            setSelectedImage(null);
          }
        }}
      >
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none shadow-2xl">
          <DialogTitle className="sr-only">
            {selectedImage?.alt || "L'Escale Vanille photo preview"}
          </DialogTitle>
          {selectedImage && (
            <div className="relative aspect-[4/3] w-full max-h-[85vh]">
              <Image
                src={selectedImage.src}
                alt={selectedImage.alt}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
