import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { resolveBookingCtaTarget } from "@/lib/media/resolve";
import type { BookingMode } from "@/types/database";
import { cn } from "@/lib/utils";

interface PropertyBookingCTAProps {
  propertySlug: string;
  bookingMode?: BookingMode;
  smoobuBookingUrl?: string | null;
  smoobuEmbedUrl?: string | null;
  roomSlug?: string | null;
  roomBookingUrlOverride?: string | null;
  verifiedSmoobuApartmentId?: string | null;
  bookingCtaLabel?: string | null;
  label?: string;
  variant?: "primary" | "vanilla" | "outline-light" | "outline-dark";
  className?: string;
}

const VARIANT_CLASSES: Record<
  NonNullable<PropertyBookingCTAProps["variant"]>,
  string
> = {
  primary:
    "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32] focus-visible:ring-offset-white",
  vanilla:
    "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]",
  "outline-light":
    "border border-[#E6D4B7]/70 hover:border-[#E6D4B7] bg-transparent hover:bg-[#F8F5EE]/10 text-[#F8F5EE] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]",
  "outline-dark":
    "border border-[#263E32]/45 hover:border-[#263E32] bg-transparent hover:bg-[#263E32]/6 text-[#263E32] focus-visible:ring-[#263E32] focus-visible:ring-offset-[#F8F5EE]",
};

/**
 * Smoobu-ready booking CTA component.
 * Supports `enquiry_only`, `smoobu_link`, and future `smoobu_embed` modes
 * without fabricating availability, pricing, or booking confirmations.
 */
export default function PropertyBookingCTA({
  propertySlug,
  bookingMode = "enquiry_only",
  smoobuBookingUrl,
  smoobuEmbedUrl,
  roomSlug,
  roomBookingUrlOverride,
  verifiedSmoobuApartmentId,
  bookingCtaLabel,
  label,
  variant = "primary",
  className,
}: PropertyBookingCTAProps) {
  const target = resolveBookingCtaTarget({
    bookingMode,
    propertySlug,
    roomSlug,
    smoobuBookingUrl,
    smoobuEmbedUrl,
    roomBookingUrlOverride,
    verifiedSmoobuApartmentId,
    bookingCtaLabel,
  });

  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-[4px] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    VARIANT_CLASSES[variant],
    className
  );

  if (target.isExternal) {
    return (
      <a
        href={target.href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        <span>{label ?? target.label}</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </a>
    );
  }

  return (
    <Link href={target.href} className={classes}>
      {label ?? target.label}
    </Link>
  );
}
