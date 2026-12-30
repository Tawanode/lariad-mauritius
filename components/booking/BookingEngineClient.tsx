"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Bath,
  BedDouble,
  CalendarCheck,
  Car,
  Clock,
  ExternalLink,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n/config";
import { getDictionary, translateText } from "@/lib/i18n/translations";
import { protectBrandNames } from "@/components/global/BrandText";

declare global {
  interface Window {
    BookingToolIframe?: {
      initialize: (options: {
        url: string;
        baseUrl: string;
        target: string;
      }) => void;
    };
  }
}

export interface BookingRoomCardData {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string | null;
  maxGuests: number;
  bedroomCount: number | null;
  bathroomCount: number | null;
  bedConfiguration: string | null;
  shortDescription: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string;
  detailHref: string;
  verifiedSmoobuApartmentId: string | null;
  embedEndpointUrl: string | null;
  isSelected: boolean;
}

interface BookingEngineClientProps {
  propertyName: string;
  propertySlug: string;
  isPrimaryProperty: boolean;
  currency: string;
  selectedRoomSlug: string | null;
  rooms: BookingRoomCardData[];
  hasEmbeddedEngine: boolean;
  activeEmbedUrl: string | null;
  enquiryFallbackEnabled: boolean;
  phone: string | null;
  whatsAppUrl: string | null;
  addressText?: string | null;
  googleMapsUrl?: string | null;
  properties: Array<{ slug: string; name: string; isActive: boolean }>;
}

const SMOOBU_SCRIPT_SRC = "https://login.smoobu.com/js/Settings/BookingToolIframe.js";
const SMOOBU_BASE_URL = "https://login.smoobu.com";
const SMOOBU_IFRAME_RESIZER_SRC =
  "https://cdnjs.cloudflare.com/ajax/libs/iframe-resizer/3.5.16/iframeResizer.min.js";

function buildBookingHref(
  propertySlug: string,
  isPrimaryProperty: boolean,
  roomSlug?: string | null
): string {
  const params = new URLSearchParams();
  if (!isPrimaryProperty) {
    params.set("property", propertySlug);
  }
  if (roomSlug) {
    params.set("room", roomSlug);
  }
  const qs = params.toString();
  return qs ? `/booking?${qs}` : "/booking";
}

function buildEnquiryHref(propertySlug: string, roomSlug?: string | null): string {
  const params = new URLSearchParams();
  params.set("property", propertySlug);
  if (roomSlug) params.set("room", roomSlug);
  return `/contact?${params.toString()}#enquiry-form`;
}

function formatCount(
  value: number | null,
  singular: string,
  plural: string
): string | null {
  if (value === null || !Number.isFinite(value) || value <= 0) return null;
  return `${value} ${value === 1 ? singular : plural}`;
}

function isOfficialWidgetEndpoint(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === "login.smoobu.com" &&
      /\/booking-tool\/iframe\/[0-9]+(?:\/[0-9A-Za-z_-]+)?$/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`
    );
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      if (existing.dataset.error === "true") {
        existing.remove();
      } else {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => reject(new Error(`Failed to load ${src}`)),
          { once: true }
        );
        return;
      }
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.smoobuBookingScript = "true";
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => {
      script.dataset.error = "true";
      reject(new Error(`Failed to load ${src}`));
    };
    document.body.appendChild(script);
  });
}

function resolveOfficialTargetId(apartmentId?: string | null): string {
  const safeId = apartmentId?.trim() ?? "";
  if (safeId && /^[0-9A-Za-z_-]{1,64}$/.test(safeId)) {
    return `apartmentIframe${safeId}`;
  }
  return "apartmentIframeAll";
}

function SmoobuBookingWidget({
  embedUrl,
  apartmentId,
  propertyName,
  roomName,
  onFallbackEnquiryHref,
}: {
  embedUrl: string;
  apartmentId: string | null;
  propertyName: string;
  roomName: string | null;
  onFallbackEnquiryHref: string;
}) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const bDict = getDictionary(locale).booking;
  const ctaDict = getDictionary(locale).cta;
  const containerId = resolveOfficialTargetId(apartmentId);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retryCount, setRetryCount] = useState(0);

  const isWidgetEndpoint = isOfficialWidgetEndpoint(embedUrl);

  useEffect(() => {
    if (!isWidgetEndpoint) {
      // Direct booking.smoobu.com iframe fallback when no login.smoobu.com JSON endpoint is configured
      return;
    }

    let cancelled = false;
    let observer: MutationObserver | null = null;
    let timeoutId: number | null = null;
    let startTimerId: number | null = null;
    const containerNode = containerRef.current;

    const dedupeContainer = () => {
      if (!containerNode) return;
      const wrappers = containerNode.querySelectorAll(
        ".smoobu-booking-tool-container"
      );
      if (wrappers.length > 1) {
        for (let i = 0; i < wrappers.length - 1; i += 1) {
          wrappers[i].remove();
        }
      }
      const iframes = containerNode.querySelectorAll("iframe");
      if (iframes.length > 1) {
        for (let i = 0; i < iframes.length - 1; i += 1) {
          iframes[i].remove();
        }
      }
    };

    const mount = async () => {
      setStatus("loading");
      if (!containerNode) return;

      // Clear any previous apartment iframe before initializing the new selection
      containerNode.innerHTML = "";

      try {
        await loadScriptOnce(SMOOBU_SCRIPT_SRC);
        if (cancelled) return;

        if (!window.BookingToolIframe?.initialize) {
          throw new Error("Smoobu BookingToolIframe script did not initialize.");
        }

        // Observe when Smoobu injects the iframe into our container so we can
        // gracefully fade out the loading skeleton and deduplicate rapid switches
        observer = new MutationObserver(() => {
          if (cancelled) {
            containerNode.innerHTML = "";
            return;
          }
          dedupeContainer();
          const iframe = containerNode.querySelector("iframe");
          if (iframe) {
            iframe.title = roomName
              ? `Booking engine for ${roomName} at ${propertyName}`
              : `Booking engine for ${propertyName}`;
            iframe.style.width = "100%";
            iframe.style.maxWidth = "100%";
            iframe.style.border = "0";
            iframe.setAttribute("allowtransparency", "true");
            iframe.setAttribute("allowfullscreen", "true");

            const markReady = () => {
              if (!cancelled) setStatus("ready");
            };
            iframe.addEventListener("load", markReady, { once: true });
            // Ensure ready state clears even if browser fires load immediately
            window.setTimeout(markReady, 1800);
          }
        });
        observer.observe(containerNode, { childList: true, subtree: true });

        window.BookingToolIframe.initialize({
          url: embedUrl,
          baseUrl: SMOOBU_BASE_URL,
          target: `#${containerId}`,
        });

        timeoutId = window.setTimeout(() => {
          if (!cancelled && !containerNode.querySelector("iframe")) {
            setStatus("error");
          }
        }, 12000);
      } catch {
        if (!cancelled) {
          setStatus("error");
        }
      }
    };

    // Defer by one tick so React Strict Mode's immediate unmount cancels the
    // first mount before BookingToolIframe.initialize() fires a duplicate XHR.
    startTimerId = window.setTimeout(() => {
      if (!cancelled) {
        void mount();
      }
    }, 0);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (startTimerId !== null) window.clearTimeout(startTimerId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (containerNode) {
        containerNode.innerHTML = "";
      }
    };
  }, [embedUrl, containerId, isWidgetEndpoint, propertyName, roomName, retryCount]);

  // Direct iframe mode fallback (for sanitized booking.smoobu.com URLs)
  if (!isWidgetEndpoint) {
    return (
      <div className="relative w-full overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white shadow-[0_8px_32px_-16px_rgba(38,62,50,0.12)]">
        <iframe
          src={embedUrl}
          title={
            roomName
              ? `Booking engine for ${roomName} at ${propertyName}`
              : `Booking engine for ${propertyName}`
          }
          className="block w-full min-h-[760px] border-0"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          onLoad={() => setStatus("ready")}
          onError={() => setStatus("error")}
        />
        {status === "error" ? (
          <div className="p-8 text-center space-y-4">
            <p className="font-button text-sm text-[#62685F]">
              Unable to load the booking engine right now. Please try again or contact us directly.
            </p>
            <Link
              href={onFallbackEnquiryHref}
              className="inline-flex items-center justify-center rounded-[4px] bg-[#263E32] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE]"
            >
              Send an Enquiry
            </Link>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-[6px] border border-[#E6D4B7] bg-white shadow-[0_12px_40px_-20px_rgba(38,62,50,0.16)] overflow-x-hidden">
      {/* Subtle top accent bar matching brand identity */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D4B7]/70 bg-[#FAF8F3] px-4 sm:px-6 py-3">
        <div className="inline-flex items-center gap-2 font-button text-xs font-medium text-[#263E32]">
          <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {roomName
              ? bDict.liveAvailabilityRoom(roomName)
              : bDict.liveAvailabilityProperty(propertyName)}
          </span>
        </div>
        <div className="inline-flex items-center gap-1.5 font-button text-[11px] text-[#62685F]">
          <Lock className="h-3.5 w-3.5 text-[#263E32]" aria-hidden="true" />
          <span>{bDict.securedBySmoobu}</span>
        </div>
      </div>

      {/* Loading skeleton shown until Smoobu iframe initializes */}
      {status === "loading" ? (
        <div
          aria-live="polite"
          aria-busy="true"
          className="px-5 sm:px-8 py-10 space-y-6 animate-pulse"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-12 rounded-[4px] bg-[#E6D4B7]/35" />
            <div className="h-12 rounded-[4px] bg-[#E6D4B7]/35" />
            <div className="h-12 rounded-[4px] bg-[#263E32]/15" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
            <div className="md:col-span-7 space-y-3">
              <div className="h-56 rounded-[4px] bg-[#F8F5EE] border border-[#E6D4B7]/50" />
              <div className="h-4 w-2/3 rounded bg-[#E6D4B7]/35" />
            </div>
            <div className="md:col-span-5 space-y-3">
              <div className="h-10 rounded-[4px] bg-[#E6D4B7]/30" />
              <div className="h-10 rounded-[4px] bg-[#E6D4B7]/25" />
              <div className="h-24 rounded-[4px] bg-[#F8F5EE] border border-[#E6D4B7]/50" />
              <div className="h-12 rounded-[4px] bg-[#263E32]/20" />
            </div>
          </div>
          <p className="text-center font-button text-xs text-[#62685F] pt-2">
            {bDict.loadingRates}
          </p>
        </div>
      ) : null}

      {/* Official Smoobu BookingToolIframe target container */}
      <div
        id={containerId}
        ref={containerRef}
        className={`w-full px-2 sm:px-5 md:px-6 py-4 sm:py-6 transition-opacity duration-300 [&_.smoobu-booking-tool-container]:w-full [&_.smoobu-booking-tool-container_iframe]:!w-full [&_.smoobu-booking-tool-container_iframe]:!max-w-full [&_.smoobu-booking-tool-container_iframe]:mx-auto [&_.smoobu-booking-tool-container_iframe]:block [&_.smoobu-booking-tool-container_iframe]:border-0 ${
          status === "ready"
            ? "opacity-100 min-h-[420px]"
            : status === "loading"
              ? "opacity-0 h-0 overflow-hidden py-0"
              : "hidden"
        }`}
      />

      {/* Graceful error fallback */}
      {status === "error" ? (
        <div className="px-6 py-12 text-center space-y-4">
          <h2 className="font-display text-[26px] text-[#232923] font-normal">
            {bDict.unavailableTitle}
          </h2>
          <p className="font-button text-sm text-[#62685F] max-w-md mx-auto leading-[1.68]">
            {bDict.unavailableDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ctaDict.tryAgain}</span>
            </button>
            <Link
              href={onFallbackEnquiryHref}
              className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/40 hover:border-[#263E32] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors"
            >
              {ctaDict.sendEnquiry}
            </Link>
          </div>
        </div>
      ) : null}

      {/* Preload hint for iframeResizer used by BookingToolIframe.js (only on /booking) */}
      <link rel="preload" href={SMOOBU_IFRAME_RESIZER_SRC} as="script" />
    </div>
  );
}

export function BookingEngineClient({
  propertyName,
  propertySlug,
  isPrimaryProperty,
  currency,
  selectedRoomSlug,
  rooms,
  hasEmbeddedEngine,
  activeEmbedUrl,
  enquiryFallbackEnabled,
  phone,
  whatsAppUrl,
  addressText,
  googleMapsUrl,
  properties,
}: BookingEngineClientProps) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const isFr = locale === "fr";
  const bDict = getDictionary(locale).booking;
  const ctaDict = getDictionary(locale).cta;

  const selectedRoom =
    rooms.find((r) => r.slug === selectedRoomSlug) ?? null;
  const generalEnquiryHref = localizeHref(
    buildEnquiryHref(propertySlug, selectedRoomSlug),
    locale
  );

  // If the visitor arrived with ?room=<unmapped-room>, show honest enquiry notice
  const isSelectedRoomUnmapped =
    Boolean(selectedRoom) && !selectedRoom?.verifiedSmoobuApartmentId;

  const canRenderEmbed =
    hasEmbeddedEngine && Boolean(activeEmbedUrl) && !isSelectedRoomUnmapped;

  return (
    <div className="space-y-8 md:space-y-10 max-w-[1040px] mx-auto">
      {/* Multi-property selector (only shown when > 1 published property exists) */}
      {properties.length > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {properties.map((prop) => (
            <Link
              key={prop.slug}
              href={localizeHref(
                `/booking?property=${encodeURIComponent(prop.slug)}`,
                locale
              )}
              className={`rounded-[4px] border px-4 py-2 font-button text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                prop.isActive
                  ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                  : "border-[#E6D4B7] bg-white text-[#263E32] hover:border-[#263E32]"
              }`}
            >
              {prop.name}
            </Link>
          ))}
        </div>
      ) : null}

      {/* Apartment Selector Tabs (All Apartments / Vanira Iti / Vanira Nui) */}
      {rooms.length > 0 && hasEmbeddedEngine ? (
        <nav
          aria-label={bDict.chooseApartmentAria}
          className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
        >
          <Link
            href={localizeHref(
              buildBookingHref(propertySlug, isPrimaryProperty, null),
              locale
            )}
            scroll={false}
            className={`rounded-[4px] border px-5 py-2.5 font-button text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
              !selectedRoom
                ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                : "border-[#E6D4B7] bg-white text-[#232923] hover:border-[#263E32] hover:text-[#263E32]"
            }`}
          >
            {bDict.allApartments}
          </Link>
          {rooms.map((room) => {
            const isActive = selectedRoom?.slug === room.slug;
            return (
              <Link
                key={room.id}
                href={localizeHref(
                  buildBookingHref(propertySlug, isPrimaryProperty, room.slug),
                  locale
                )}
                scroll={false}
                translate="no"
                className={`notranslate rounded-[4px] border px-5 py-2.5 font-button text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  isActive
                    ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                    : "border-[#E6D4B7] bg-white text-[#232923] hover:border-[#263E32] hover:text-[#263E32]"
                }`}
              >
                {room.name}
              </Link>
            );
          })}
        </nav>
      ) : null}

      {/* Selected Apartment Compact Summary Card (shows real photo & specs above checkout) */}
      {selectedRoom ? (
        <article className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white grid grid-cols-1 sm:grid-cols-12 items-stretch">
          {selectedRoom.heroImageUrl ? (
            <div className="relative sm:col-span-4 aspect-[16/10] sm:aspect-auto sm:min-h-[168px] bg-[#E6D4B7]/25">
              <Image
                src={selectedRoom.heroImageUrl}
                alt={selectedRoom.heroImageAlt}
                fill
                priority
                sizes="(max-width: 640px) 100vw, 340px"
                className="object-cover"
              />
            </div>
          ) : null}
          <div
            className={`${
              selectedRoom.heroImageUrl ? "sm:col-span-8" : "sm:col-span-12"
            } p-5 sm:p-6 flex flex-col justify-between gap-3`}
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-button text-[11px] font-semibold uppercase tracking-[0.18em] text-[#263E32]">
                  {translateText(
                    selectedRoom.categoryLabel || "Self-Catering Apartment",
                    locale
                  )}
                </p>
                <span className="rounded-[4px] bg-[#E6D4B7]/55 px-2.5 py-0.5 font-button text-[10px] font-semibold uppercase tracking-[0.14em] text-[#263E32]">
                  {bDict.selected}
                </span>
              </div>
              <h2
                translate="no"
                className="notranslate font-display text-[26px] sm:text-[30px] text-[#232923] font-normal leading-[1.14]"
              >
                {selectedRoom.name}
              </h2>
              {selectedRoom.shortDescription ? (
                <p className="font-button text-[13px] sm:text-[14px] text-[#62685F] leading-[1.6]">
                  {protectBrandNames(translateText(selectedRoom.shortDescription, locale))}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6D4B7]/60">
              <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-button text-xs sm:text-[13px] text-[#232923]">
                <div className="inline-flex items-center gap-1.5">
                  <Users
                    className="h-3.5 w-3.5 text-[#263E32]"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">
                    {locale === "fr" ? "Capacité" : "Guests"}
                  </dt>
                  <dd>{bDict.guests(selectedRoom.maxGuests)}</dd>
                </div>
                {selectedRoom.bedroomCount && selectedRoom.bedroomCount > 0 ? (
                  <div className="inline-flex items-center gap-1.5">
                    <BedDouble
                      className="h-3.5 w-3.5 text-[#263E32]"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">
                      {locale === "fr" ? "Chambres" : "Bedrooms"}
                    </dt>
                    <dd>{bDict.bedroom(selectedRoom.bedroomCount)}</dd>
                  </div>
                ) : null}
                {selectedRoom.bathroomCount && selectedRoom.bathroomCount > 0 ? (
                  <div className="inline-flex items-center gap-1.5">
                    <Bath
                      className="h-3.5 w-3.5 text-[#263E32]"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">
                      {locale === "fr" ? "Salles de bain" : "Bathrooms"}
                    </dt>
                    <dd>{bDict.bathroom(selectedRoom.bathroomCount)}</dd>
                  </div>
                ) : null}
              </dl>
              <Link
                href={localizeHref(selectedRoom.detailHref, locale)}
                className="inline-flex items-center gap-1 font-button text-xs font-medium text-[#263E32] hover:underline"
              >
                <span>{ctaDict.apartmentDetails}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      ) : null}

      {/* Official Embedded Smoobu Booking Engine */}
      {canRenderEmbed && activeEmbedUrl ? (
        <div className="space-y-4">
          <SmoobuBookingWidget
            key={`${selectedRoom?.verifiedSmoobuApartmentId ?? "all"}:${activeEmbedUrl}`}
            embedUrl={activeEmbedUrl}
            apartmentId={selectedRoom?.verifiedSmoobuApartmentId ?? null}
            propertyName={propertyName}
            roomName={selectedRoom?.name ?? null}
            onFallbackEnquiryHref={generalEnquiryHref}
          />
          <div className="space-y-1.5 px-1 font-button text-xs text-[#62685F]">
            <div className="flex flex-wrap items-center gap-1.5">
              <ShieldCheck
                className="h-4 w-4 text-[#263E32] shrink-0"
                aria-hidden="true"
              />
              <span>{bDict.trustNote(currency)}</span>
            </div>
            {bDict.smoobuLangNote ? (
              <p className="pl-5 text-[11px] text-[#62685F]/85">
                {bDict.smoobuLangNote}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Apartment Overview Cards (shown when enquiry-only or viewing unmapped room) */}
      {(!canRenderEmbed && rooms.length > 0) ? (
        <div
          className={`grid grid-cols-1 gap-6 ${
            rooms.length === 1
              ? "max-w-xl mx-auto"
              : "md:grid-cols-2"
          }`}
        >
          {rooms.map((room) => {
            const roomEnquiryHref = buildEnquiryHref(propertySlug, room.slug);
            const roomBookingHref = buildBookingHref(
              propertySlug,
              isPrimaryProperty,
              room.slug
            );
            const isBookable =
              hasEmbeddedEngine && Boolean(room.verifiedSmoobuApartmentId);

            return (
              <article
                key={room.id}
                className={`overflow-hidden flex flex-col justify-between rounded-[6px] border bg-white ${
                  room.isSelected
                    ? "border-[#263E32] ring-1 ring-[#263E32]/20"
                    : "border-[#E6D4B7]"
                }`}
              >
                {room.heroImageUrl ? (
                  <div className="relative aspect-[16/10] w-full bg-[#E6D4B7]/25">
                    <Image
                      src={room.heroImageUrl}
                      alt={room.heroImageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between gap-5">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <p className="font-button text-[11px] font-semibold uppercase tracking-[0.2em] text-[#263E32]">
                        {room.categoryLabel || "Self-Catering Apartment"}
                      </p>
                      <h2
                        translate="no"
                        className="notranslate font-display text-[28px] sm:text-[32px] text-[#232923] font-normal leading-[1.12]"
                      >
                        {room.name}
                      </h2>
                    </div>
                    {room.shortDescription ? (
                      <p className="font-button text-[14px] text-[#62685F] leading-[1.65]">
                        {protectBrandNames(room.shortDescription)}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-3">
                    {isBookable ? (
                      <Link
                        href={localizeHref(roomBookingHref, locale)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors"
                      >
                        <span>{ctaDict.checkAvailability}</span>
                      </Link>
                    ) : (
                      <Link
                        href={localizeHref(roomEnquiryHref, locale)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors"
                      >
                        <span>{ctaDict.sendEnquiry}</span>
                        <MessageCircle
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                    <div className="flex items-center justify-between font-button text-xs">
                      <Link
                        href={localizeHref(room.detailHref, locale)}
                        className="inline-flex items-center gap-1 font-medium text-[#263E32] hover:underline"
                      >
                        <span>{ctaDict.apartmentDetails}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {/* Practical Stay Information (verified facts for booking confidence) */}
      <section
        aria-labelledby="booking-practical-info-heading"
        className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6D4B7]/60 pb-3">
          <h2
            id="booking-practical-info-heading"
            className="font-display text-[22px] sm:text-[26px] text-[#232923] font-normal leading-[1.2]"
          >
            {isFr ? "Informations pratiques pour votre séjour" : "Practical Stay Information"}
          </h2>
          <div className="flex flex-wrap items-center gap-4 font-button text-xs">
            <Link
              href={localizeHref("/rooms", locale)}
              className="font-medium text-[#263E32] hover:underline"
            >
              {isFr ? "Comparer les appartements" : "Compare apartments"}
            </Link>
            <Link
              href={localizeHref("/contact", locale)}
              className="font-medium text-[#263E32] hover:underline"
            >
              {isFr ? "Règlement & conditions" : "House rules & policies"}
            </Link>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 font-button text-[13px] leading-[1.6] text-[#62685F]">
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <dt className="font-semibold text-[#232923]">
                {isFr ? "Adresse exacte" : "Exact Location"}
              </dt>
              <dd>
                <span>
                  {addressText || "2 Aroa Aline, 98702 Fa'a'ā, Tahiti, French Polynesia"}
                </span>
                {googleMapsUrl ? (
                  <>
                    {" "}
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#263E32] hover:underline"
                    >
                      <span>{isFr ? "Itinéraire" : "Directions"}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </>
                ) : null}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Plane className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <dt className="font-semibold text-[#232923]">
                {isFr ? "Proximité de l'aéroport" : "Airport Distance"}
              </dt>
              <dd>
                {isFr
                  ? "À 500 m de l'aéroport international de Tahiti-Faa'a (environ 7 min à pied ou 2 min en voiture)."
                  : "500 m from Tahiti-Faa'a International Airport (approx. 7-minute walk or 2-minute drive)."}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Car className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <dt className="font-semibold text-[#232923]">
                {isFr ? "Stationnement & transport" : "Parking & Transport"}
              </dt>
              <dd>
                {isFr
                  ? "Parking privé gratuit sur place. Accès à pied depuis le terminal, taxis aux arrivées et location de voiture à proximité."
                  : "Free private on-site parking. Walkable from the terminal, taxis available at arrivals, and car rental nearby."}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <dt className="font-semibold text-[#232923]">
                {isFr ? "Arrivée & départ" : "Check-in & Check-out"}
              </dt>
              <dd>
                {isFr
                  ? "Horaires flexibles coordonnés selon votre vol. Indiquez votre heure d'arrivée pour organiser l'accès."
                  : "Flexible check-in and check-out coordinated around your flight schedule. Share your arrival time in advance."}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:col-span-2">
            <Home className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <dt className="font-semibold text-[#232923]">
                {isFr ? "Équipements inclus" : "Apartment Facilities"}
              </dt>
              <dd>
                {isFr
                  ? "Appartements indépendants avec salle de bain privative, kitchenette équipée, climatisation, Wi-Fi gratuit et terrasse ou balcon privé. Hébergement non-fumeur à l'intérieur."
                  : "Self-catering apartments with private bathroom, equipped kitchenette, air conditioning, free Wi-Fi, and private terrace or covered balcony. Non-smoking indoors."}
              </dd>
            </div>
          </div>
        </dl>
      </section>

      {/* Direct Enquiry & WhatsApp Fallback */}
      {enquiryFallbackEnabled || !canRenderEmbed ? (
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-[24px] sm:text-[28px] text-[#232923] font-normal leading-[1.18]">
              {canRenderEmbed
                ? bDict.needAssistanceTitle
                : bDict.directEnquiriesTitle}
            </h2>
            <p className="font-button text-[14px] text-[#62685F] leading-[1.68]">
              {canRenderEmbed
                ? bDict.needAssistanceDesc(propertyName)
                : bDict.directEnquiriesDesc}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href={generalEnquiryHref}
              className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/45 hover:border-[#263E32] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors"
            >
              {ctaDict.contactAndEnquiry}
            </Link>
            {whatsAppUrl ? (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-5 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            ) : null}
            {phone ? (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center justify-center gap-1.5 px-2 py-2 font-button text-xs font-medium text-[#263E32] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{phone}</span>
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
