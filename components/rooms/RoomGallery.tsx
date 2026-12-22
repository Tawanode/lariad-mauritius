"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLenis } from "@/components/global/LenisProvider";
import { dedupeRoomGalleryImages } from "@/lib/media/gallery";
import { getLocaleFromPathname } from "@/lib/i18n/config";
import { getDictionary, translateText } from "@/lib/i18n/translations";

export interface GalleryImageItem {
  src: string;
  alt: string;
  caption?: string | null;
}

interface RoomGalleryProps {
  images: GalleryImageItem[];
  roomName: string;
  variant?: "default" | "compact-carousel";
  prioritizeFirst?: boolean;
}

const SWIPE_THRESHOLD_PX = 40;

export default function RoomGallery({
  images,
  roomName,
  variant = "default",
  prioritizeFirst = false,
}: RoomGalleryProps) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const roomDict = getDictionary(locale).room;

  const uniqueImages = useMemo(
    () => dedupeRoomGalleryImages(images),
    [images]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const lenis = useLenis();
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const lightboxTouchStartX = useRef<number | null>(null);
  const lightboxTouchStartY = useRef<number | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);

  const count = uniqueImages.length;
  const safeIndex = count > 0 ? selectedIndex % count : 0;
  const activeImage = uniqueImages[safeIndex];
  const hasMultiple = count > 1;

  // Mount only the active slide and its immediate neighbors for smooth lazy crossfades
  const mountedIndices = useMemo(() => {
    const set = new Set<number>();
    if (count === 0) return set;
    set.add(safeIndex);
    if (count > 1) {
      set.add((safeIndex + 1) % count);
      set.add((safeIndex - 1 + count) % count);
    }
    return set;
  }, [safeIndex, count]);

  const goPrev = () => {
    if (count <= 1) return;
    setSelectedIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = () => {
    if (count <= 1) return;
    setSelectedIndex((prev) => (prev + 1) % count);
  };

  const openLightbox = useCallback(() => {
    setLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    // Return focus to the fullscreen trigger for accessibility
    window.requestAnimationFrame(() => {
      triggerButtonRef.current?.focus({ preventScroll: true });
    });
  }, []);

  // Lock & restore background scroll through Lenis + body overflow
  useEffect(() => {
    if (!lightboxOpen) return;

    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft" && count > 1) {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + count) % count);
      } else if (e.key === "ArrowRight" && count > 1) {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % count);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [lightboxOpen, lenis, count, closeLightbox]);

  // Keep active thumbnail visible in lightbox horizontal strip
  useEffect(() => {
    if (!lightboxOpen) return;
    const node = thumbRefs.current[safeIndex];
    node?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [lightboxOpen, safeIndex]);

  const handleTouchStart = (
    e: React.TouchEvent,
    startXRef: React.MutableRefObject<number | null>,
    startYRef: React.MutableRefObject<number | null>
  ) => {
    if (count <= 1) return;
    const touch = e.touches[0];
    if (!touch) return;
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
  };

  const handleTouchEnd = (
    e: React.TouchEvent,
    startXRef: React.MutableRefObject<number | null>,
    startYRef: React.MutableRefObject<number | null>
  ) => {
    if (count <= 1 || startXRef.current === null || startYRef.current === null) {
      startXRef.current = null;
      startYRef.current = null;
      return;
    }
    const touch = e.changedTouches[0];
    const startX = startXRef.current;
    const startY = startYRef.current;
    startXRef.current = null;
    startYRef.current = null;
    if (!touch) return;

    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    // Only trigger swipe when horizontal intent dominates
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (!activeImage) return null;

  const isCompact = variant === "compact-carousel";

  const lightboxPortal =
    lightboxOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${roomName} photo viewer`}
            data-lenis-prevent
            className="fixed inset-0 z-[100] flex flex-col bg-[#0E1813]/96 text-[#F8F5EE] select-none"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
          >
            {/* Top Bar: Counter & Close */}
            <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 shrink-0 border-b border-[#F8F5EE]/10">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-button text-xs sm:text-[13px] font-medium tracking-[0.14em] uppercase text-[#E6D4B7] truncate">
                  {roomName}
                </span>
                {hasMultiple ? (
                  <span
                    aria-live="polite"
                    className="rounded-[4px] bg-[#F8F5EE]/10 px-2.5 py-0.5 font-button text-xs tabular-nums text-[#F8F5EE]/90 shrink-0"
                  >
                    {safeIndex + 1} / {count}
                  </span>
                ) : null}
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeLightbox}
                aria-label={roomDict.closeViewer}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#F8F5EE]/10 hover:bg-[#F8F5EE]/20 text-[#F8F5EE] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Main Uncropped Photo Stage */}
            <div
              className="relative flex-1 min-h-0 flex items-center justify-center px-3 sm:px-14 py-3 sm:py-5"
              onTouchStart={(e) =>
                handleTouchStart(e, lightboxTouchStartX, lightboxTouchStartY)
              }
              onTouchEnd={(e) =>
                handleTouchEnd(e, lightboxTouchStartX, lightboxTouchStartY)
              }
              onClick={(e) => {
                if (e.target === e.currentTarget) closeLightbox();
              }}
            >
              {hasMultiple ? (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={roomDict.previousPhoto}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#14231C]/80 hover:bg-[#263E32] border border-[#F8F5EE]/15 text-[#F8F5EE] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}

              <div className="relative w-full h-full max-w-[1400px] mx-auto">
                <Image
                  key={activeImage.src}
                  src={activeImage.src}
                  alt={activeImage.alt || roomName}
                  fill
                  sizes="100vw"
                  className="object-contain transition-opacity duration-[250ms] ease-out"
                />
              </div>

              {hasMultiple ? (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={roomDict.nextPhoto}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#14231C]/80 hover:bg-[#263E32] border border-[#F8F5EE]/15 text-[#F8F5EE] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Caption + Compact Thumbnail Strip */}
            <div className="shrink-0 px-4 sm:px-6 pb-4 pt-2 border-t border-[#F8F5EE]/10 space-y-3">
              {activeImage.caption ? (
                <p className="text-center font-button text-xs sm:text-sm text-[#F8F5EE]/85 max-w-2xl mx-auto leading-relaxed">
                  {translateText(activeImage.caption, locale)}
                </p>
              ) : null}

              {hasMultiple ? (
                <div
                  role="group"
                  aria-label={`${roomName} photo thumbnails`}
                  data-lenis-prevent
                  className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 max-w-full"
                >
                  {uniqueImages.map((img, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={img.src}
                        ref={(el) => {
                          thumbRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        aria-pressed={isActive}
                        aria-label={`View photo ${idx + 1} of ${count}: ${img.alt || roomName}`}
                        className={cn(
                          "relative h-12 w-16 sm:h-14 sm:w-[76px] shrink-0 rounded-[4px] overflow-hidden bg-[#1B2B23] cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]",
                          isActive
                            ? "ring-2 ring-[#E6D4B7] opacity-100"
                            : "opacity-55 hover:opacity-90"
                        )}
                      >
                        <Image
                          src={img.src}
                          alt=""
                          fill
                          loading="lazy"
                          sizes="80px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="w-full">
      {/* Main Photo / Inline Carousel (exact aspect-[4/3] dimensions preserved) */}
      <div
        role="region"
        aria-roledescription={hasMultiple ? "carousel" : undefined}
        aria-label={`${roomName} photographs`}
        className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 group"
        onTouchStart={(e) => handleTouchStart(e, touchStartX, touchStartY)}
        onTouchEnd={(e) => handleTouchEnd(e, touchStartX, touchStartY)}
      >
        {/* Crossfading slides (no auto-advance, 250ms transition, zero layout shift) */}
        <button
          type="button"
          onClick={openLightbox}
          aria-label={roomDict.openFullscreen(roomName, safeIndex + 1, count)}
          className="absolute inset-0 w-full h-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E6D4B7]"
        >
          {uniqueImages.map((img, idx) => {
            const isActive = idx === safeIndex;
            const shouldMount = isActive || mountedIndices.has(idx);
            if (!shouldMount) return null;

            return (
              <Image
                key={img.src}
                src={img.src}
                alt={img.alt || roomName}
                fill
                priority={prioritizeFirst && idx === 0}
                loading={prioritizeFirst && idx === 0 ? "eager" : "lazy"}
                sizes="(max-width: 1024px) 100vw, 50vw"
                aria-hidden={!isActive}
                className={cn(
                  "object-cover transition-opacity duration-[250ms] ease-out",
                  isActive ? "opacity-100 z-[1]" : "opacity-0 z-0 pointer-events-none"
                )}
              />
            );
          })}
        </button>

        {/* Subtle edge vignette when controls are visible for legibility */}
        {hasMultiple ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#14231C]/45 to-transparent z-[2]"
          />
        ) : null}

        {/* Previous / Next arrow controls (only when > 1 image) */}
        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Previous photo"
              className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-[3] flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#14231C]/70 hover:bg-[#14231C]/90 text-[#F8F5EE] backdrop-blur-[2px] transition-all opacity-90 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Next photo"
              className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-[3] flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#14231C]/70 hover:bg-[#14231C]/90 text-[#F8F5EE] backdrop-blur-[2px] transition-all opacity-90 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </button>
          </>
        ) : null}

        {/* Compact counter badge (bottom-left, only when > 1 image) */}
        {hasMultiple ? (
          <span
            aria-live="polite"
            className="pointer-events-none absolute bottom-3 left-3 z-[3] rounded-[4px] bg-[#14231C]/75 px-2.5 py-1 font-button text-[11px] sm:text-xs font-medium tracking-[0.06em] tabular-nums text-[#F8F5EE] backdrop-blur-[2px]"
          >
            {safeIndex + 1}/{count}
          </span>
        ) : null}

        {/* Discreet fullscreen gallery control (bottom-right) */}
        <button
          ref={triggerButtonRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openLightbox();
          }}
          aria-label={roomDict.viewFullSize(roomName)}
          className="absolute bottom-3 right-3 z-[3] w-9 h-9 sm:w-10 sm:h-10 rounded-[4px] bg-[#14231C]/75 hover:bg-[#14231C]/95 text-[#F8F5EE] backdrop-blur-[2px] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Default thumbnail strip preserved ONLY for non-compact fallback usage */}
      {!isCompact && hasMultiple ? (
        <div
          role="group"
          aria-label={`${roomName} photo thumbnails`}
          className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-3"
        >
          {uniqueImages.map((img, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={img.src}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                aria-label={`View photo ${idx + 1} of ${count}: ${img.alt || roomName}`}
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
      ) : null}

      {lightboxPortal}
    </div>
  );
}
