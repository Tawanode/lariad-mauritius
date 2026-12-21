"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useLenis } from "@/components/global/LenisProvider";

export interface GalleryImageItem {
  src: string;
  alt: string;
}

interface RoomGalleryProps {
  images: GalleryImageItem[];
  roomName: string;
}

export default function RoomGallery({ images, roomName }: RoomGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lenis = useLenis();

  const activeImage = images[selectedIndex] ?? images[0];
  if (!activeImage) return null;

  return (
    <div className="w-full">
      {/* Main Photo */}
      <div className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 group">
        <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          loading="lazy"
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
        />
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`View full-size photo of ${roomName}`}
          className="absolute bottom-3 right-3 w-10 h-10 rounded-[4px] bg-[#14231C]/80 hover:bg-[#14231C] text-[#F8F5EE] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div
          role="group"
          aria-label={`${roomName} photo thumbnails`}
          className="grid grid-cols-3 gap-3 mt-3"
        >
          {images.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={img.src}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                aria-label={`View photo ${idx + 1} of ${images.length}: ${img.alt}`}
                className={cn(
                  "relative w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-[#E6D4B7]/25 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2",
                  isSelected
                    ? "ring-2 ring-[#263E32] ring-offset-2 opacity-100"
                    : "opacity-75 hover:opacity-100"
                )}
              >
                <Image
                  src={img.src}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 33vw, 18vw"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox using existing Dialog */}
      <Dialog
        open={lightboxOpen}
        onOpenChange={(open) => {
          setLightboxOpen(open);
          if (open) {
            lenis?.stop();
          } else {
            lenis?.start();
          }
        }}
      >
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none shadow-2xl">
          <DialogTitle className="sr-only">
            {activeImage.alt}
          </DialogTitle>
          {lightboxOpen && (
            <div className="relative aspect-[4/3] w-full max-h-[85vh]">
              <Image
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
