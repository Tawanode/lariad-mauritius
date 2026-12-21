"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { PublicImage } from "@/components/public/PublicImage";
import { Maximize2, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { GalleryItem } from "@/data/content";
import { cn } from "@/lib/utils";

const ALL_CATEGORY = "All Photos";

const ORDERED_CATEGORIES = [
  "Property & Exterior",
  "Vanira Iti",
  "Vanira Nui",
  "Facilities & Amenities",
  "Tahiti Experiences",
];

export interface GalleryGridItem extends GalleryItem {
  propertySlug?: string | null;
  propertyName?: string | null;
}

interface GalleryGridProps {
  items: GalleryGridItem[];
  properties?: Array<{ slug: string; name: string }>;
}

export default function GalleryGrid({ items, properties }: GalleryGridProps) {
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);
  const [activePropertySlug, setActivePropertySlug] = useState<string>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const lastOpenedIdRef = useRef<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const showPropertyFilter = Boolean(properties && properties.length >= 2);

  const propertyFilteredItems = useMemo(() => {
    if (!showPropertyFilter || activePropertySlug === "all") return items;
    return items.filter((item) => item.propertySlug === activePropertySlug);
  }, [activePropertySlug, items, showPropertyFilter]);

  // Build available non-empty categories preserving defined order
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of propertyFilteredItems) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }

    const result: { label: string; count: number }[] = [
      { label: ALL_CATEGORY, count: propertyFilteredItems.length },
    ];

    for (const cat of ORDERED_CATEGORIES) {
      const count = counts.get(cat) ?? 0;
      if (count > 0) result.push({ label: cat, count });
    }

    // Include any unexpected CMS-managed categories
    for (const [cat, count] of counts.entries()) {
      if (!ORDERED_CATEGORIES.includes(cat) && count > 0) {
        result.push({ label: cat, count });
      }
    }

    return result;
  }, [propertyFilteredItems]);

  const filteredItems = useMemo(() => {
    if (activeCategory === ALL_CATEGORY) return propertyFilteredItems;
    return propertyFilteredItems.filter((item) => item.category === activeCategory);
  }, [activeCategory, propertyFilteredItems]);

  const activePhoto =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  const openLightbox = (index: number, id: string) => {
    lastOpenedIdRef.current = id;
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    const id = lastOpenedIdRef.current;
    if (id) {
      // Restore focus to the originating thumbnail button
      requestAnimationFrame(() => {
        triggerRefs.current.get(id)?.focus();
      });
    }
  }, []);

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const lightboxOpen = lightboxIndex !== null;

  // Body scroll lock, focus entry, and keyboard navigation for lightbox
  useEffect(() => {
    if (!lightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        showPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, closeLightbox, showPrev, showNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(deltaX) >= 45) {
      if (deltaX < 0) showNext();
      else showPrev();
    }
  };

  const isAllView = activeCategory === ALL_CATEGORY;

  return (
    <div>
      {/* Property Filter Controls (shown only when >= 2 published properties share gallery) */}
      {showPropertyFilter && properties ? (
        <div
          role="group"
          aria-label="Filter gallery photographs by property"
          className="mb-4 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            aria-pressed={activePropertySlug === "all"}
            onClick={() => {
              setActivePropertySlug("all");
              setActiveCategory(ALL_CATEGORY);
              setLightboxIndex(null);
            }}
            className={cn(
              "rounded-[4px] px-4 py-1.5 font-button text-xs font-medium transition-colors cursor-pointer",
              activePropertySlug === "all"
                ? "bg-[#263E32] text-[#F8F5EE]"
                : "border border-[#D9CEB8] text-[#232923] hover:border-[#263E32]"
            )}
          >
            All Properties
          </button>
          {properties.map((prop) => (
            <button
              key={prop.slug}
              type="button"
              aria-pressed={activePropertySlug === prop.slug}
              onClick={() => {
                setActivePropertySlug(prop.slug);
                setActiveCategory(ALL_CATEGORY);
                setLightboxIndex(null);
              }}
              className={cn(
                "rounded-[4px] px-4 py-1.5 font-button text-xs font-medium transition-colors cursor-pointer",
                activePropertySlug === prop.slug
                  ? "bg-[#263E32] text-[#F8F5EE]"
                  : "border border-[#D9CEB8] text-[#232923] hover:border-[#263E32]"
              )}
            >
              {prop.name}
            </button>
          ))}
        </div>
      ) : null}

      {/* Category Filter Controls */}
      <div
        role="group"
        aria-label="Filter gallery photographs by category"
        className="mb-8 md:mb-10 flex items-center sm:flex-wrap sm:justify-center gap-2 sm:gap-2.5 overflow-x-auto pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {categories.map((cat) => {
          const isActive = activeCategory === cat.label;
          return (
            <button
              key={cat.label}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setActiveCategory(cat.label);
                setLightboxIndex(null);
              }}
              className={cn(
                "shrink-0 rounded-[4px] border px-4 py-2 font-button text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2",
                isActive
                  ? "bg-[#263E32] border-[#263E32] text-[#F8F5EE]"
                  : "bg-transparent border-[#E6D4B7] text-[#232923] hover:bg-[#E6D4B7]/30 hover:border-[#263E32]/40"
              )}
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "ml-1.5 text-[11px]",
                  isActive ? "text-[#E6D4B7]" : "text-[#62685F]"
                )}
              >
                ({cat.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Editorial CSS Grid */}
      {filteredItems.length === 0 ? (
        <div
          role="status"
          className="text-center py-16 px-6 border border-[#E6D4B7]/70 rounded-[6px] bg-white"
        >
          <p className="font-display text-2xl text-[#232923] mb-2">
            No photographs available
          </p>
          <p className="font-button text-sm text-[#62685F]">
            There are currently no photographs assigned to this category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
          {filteredItems.map((item, idx) => {
            const shouldSpanTwo = isAllView && item.featured;
            const isSingleFiltered = !isAllView && filteredItems.length === 1;

            return (
              <figure
                key={item.id}
                className={cn(
                  "group relative m-0",
                  shouldSpanTwo
                    ? "col-span-2"
                    : isSingleFiltered
                      ? "col-span-2 lg:col-span-2 lg:col-start-1"
                      : "col-span-1"
                )}
              >
                <button
                  ref={(el) => {
                    if (el) triggerRefs.current.set(item.id, el);
                    else triggerRefs.current.delete(item.id);
                  }}
                  type="button"
                  onClick={() => openLightbox(idx, item.id)}
                  aria-label={`Open photo: ${item.caption} (${item.category})`}
                  className={cn(
                    "relative block w-full overflow-hidden rounded-[6px] bg-[#E6D4B7]/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2",
                    shouldSpanTwo ? "aspect-[16/10]" : "aspect-[4/3]"
                  )}
                >
                  <PublicImage
                    src={item.src}
                    alt={item.alt}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                    loading={idx < 2 ? "eager" : "lazy"}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    sizes={
                      shouldSpanTwo
                        ? "(max-width: 1024px) 100vw, 66vw"
                        : "(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                    }
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />

                  {/* Subtle desktop hover caption reveal without obscuring photo */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none hidden sm:flex absolute inset-x-0 bottom-0 p-4 pt-12 items-end justify-between gap-3 bg-gradient-to-t from-[#141A16]/70 via-[#141A16]/25 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 motion-reduce:transition-none"
                  >
                    <div className="text-left min-w-0">
                      <p className="font-button text-[11px] uppercase tracking-[0.14em] text-[#E6D4B7]">
                        {item.category}
                      </p>
                      <p className="font-button text-sm text-[#F8F5EE] font-medium truncate">
                        {item.caption}
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-[4px] bg-[#141A16]/75 text-[#F8F5EE] flex items-center justify-center shrink-0">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>

                <figcaption className="sr-only">
                  {item.caption} — {item.category}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {/* Accessible Fullscreen Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing photograph: ${activePhoto.caption}`}
          className="fixed inset-0 z-50 bg-[#141A16]/95 flex flex-col justify-between p-4 sm:p-6 md:p-8"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 text-[#F8F5EE] shrink-0">
            <div className="min-w-0">
              <p className="font-button text-[11px] uppercase tracking-[0.18em] text-[#E6D4B7]">
                {activePhoto.category}
              </p>
              <p
                aria-live="polite"
                className="font-button text-xs sm:text-sm text-[#F8F5EE]/80 mt-0.5"
              >
                {lightboxIndex + 1} / {filteredItems.length}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              aria-label="Close photo viewer"
              className="w-10 h-10 rounded-[4px] border border-[#F8F5EE]/25 hover:border-[#E6D4B7] text-[#F8F5EE] hover:text-[#E6D4B7] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Central Image & Prev/Next Controls */}
          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous photograph"
                className="absolute left-0 sm:left-2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-[4px] bg-[#141A16]/75 hover:bg-[#263E32] border border-[#F8F5EE]/20 text-[#F8F5EE] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </button>
            )}

            <div className="relative w-full h-full max-w-5xl max-h-[72vh] mx-auto">
              <PublicImage
                key={activePhoto.src}
                src={activePhoto.src}
                alt={activePhoto.alt}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                aria-label="Next photograph"
                className="absolute right-0 sm:right-2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-[4px] bg-[#141A16]/75 hover:bg-[#263E32] border border-[#F8F5EE]/20 text-[#F8F5EE] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Caption Bar */}
          <div className="text-center shrink-0 max-w-2xl mx-auto">
            <p className="font-display text-xl sm:text-2xl text-[#F8F5EE] font-normal">
              {activePhoto.caption}
            </p>
            <p className="font-button text-xs text-[#F8F5EE]/65 mt-1">
              {activePhoto.alt}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
