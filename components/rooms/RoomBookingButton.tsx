"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { resolveBookingCtaTarget } from "@/lib/media/resolve";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n/config";
import { translateText } from "@/lib/i18n/translations";
import type { BookingMode } from "@/types/database";
import { cn } from "@/lib/utils";

interface RoomBookingButtonProps {
  label: string;
  roomSelection?: string;
  propertySlug?: string;
  roomSlug?: string;
  bookingMode?: BookingMode;
  smoobuBookingUrl?: string | null;
  smoobuEmbedUrl?: string | null;
  roomBookingUrlOverride?: string | null;
  verifiedSmoobuApartmentId?: string | null;
  variant?: "primary" | "vanilla" | "outline-light" | "outline-dark";
  className?: string;
}

function resolveEnquiryHref(roomSelection?: string, propertySlug?: string): string {
  const params = new URLSearchParams();
  if (propertySlug) {
    params.set("property", propertySlug);
  }

  if (roomSelection) {
    const normalized = roomSelection.trim().toLowerCase();
    if (normalized.includes("vanira-iti") || normalized.includes("iti")) {
      params.set("room", "vanira-iti");
    } else if (normalized.includes("vanira-nui") || normalized.includes("nui")) {
      params.set("room", "vanira-nui");
    } else {
      params.set("room", normalized);
    }
  }

  const query = params.toString();
  return query ? `/contact?${query}#enquiry-form` : "/contact#enquiry-form";
}

export default function RoomBookingButton({
  label,
  roomSelection,
  propertySlug,
  roomSlug,
  bookingMode = "enquiry_only",
  smoobuBookingUrl,
  smoobuEmbedUrl,
  roomBookingUrlOverride,
  verifiedSmoobuApartmentId,
  variant = "primary",
  className,
}: RoomBookingButtonProps) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-[4px] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    variant === "vanilla"
      ? "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]"
      : variant === "outline-light"
        ? "border border-[#E6D4B7]/70 hover:border-[#E6D4B7] bg-transparent hover:bg-[#F8F5EE]/10 text-[#F8F5EE] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]"
        : variant === "outline-dark"
          ? "border border-[#263E32]/45 hover:border-[#263E32] bg-transparent hover:bg-[#263E32]/6 text-[#263E32] focus-visible:ring-[#263E32] focus-visible:ring-offset-[#F8F5EE]"
          : "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32] focus-visible:ring-offset-white",
    className
  );

  if (propertySlug && (bookingMode === "smoobu_link" || bookingMode === "smoobu_embed")) {
    const isPrimaryProperty = propertySlug === "lescale-vanille";
    const target = resolveBookingCtaTarget({
      bookingMode,
      propertySlug,
      roomSlug: roomSlug ?? null,
      smoobuBookingUrl,
      smoobuEmbedUrl,
      roomBookingUrlOverride,
      verifiedSmoobuApartmentId,
      preferInternalBooking: true,
      includePropertyParam: !isPrimaryProperty,
    });
    return (
      <Link href={localizeHref(target.href, locale)} className={classes}>
        {translateText(label, locale)}
      </Link>
    );
  }

  const href = roomSlug && propertySlug
    ? `/contact?property=${encodeURIComponent(propertySlug)}&room=${encodeURIComponent(roomSlug)}#enquiry-form`
    : resolveEnquiryHref(roomSelection, propertySlug);

  return (
    <Link href={localizeHref(href, locale)} className={classes}>
      {translateText(label, locale)}
    </Link>
  );
}
