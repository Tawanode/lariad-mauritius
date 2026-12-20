export type MediaSourceType = "supabase_storage" | "local_static";
export type MediaVisibility = "private_draft" | "public_published" | "admin_export";

export interface ResolvableMediaAsset {
  source_type?: MediaSourceType | string | null;
  visibility?: MediaVisibility | string | null;
  storage_bucket?: string | null;
  storage_path?: string | null;
  public_url?: string | null;
}

/**
 * Resolves a validated public image URL from either a local optimized static
 * WebP asset or a public Supabase Storage asset.
 *
 * Strictly rejects `private_draft`, `admin_export`, path traversal (`..`),
 * non-public buckets, and unsafe URL schemes.
 */
export function resolvePublicMediaUrl(
  asset: ResolvableMediaAsset | null | undefined,
  supabaseUrl?: string | null
): string | null {
  if (!asset) return null;
  if (asset.visibility !== "public_published") return null;

  const sourceType = asset.source_type ?? "supabase_storage";
  const path = asset.storage_path?.trim() ?? "";

  if (sourceType === "local_static") {
    if (!path.startsWith("/images/") || path.includes("..")) {
      return null;
    }
    if (asset.storage_bucket !== null && asset.storage_bucket !== undefined) {
      return null;
    }
    return path;
  }

  if (sourceType === "supabase_storage") {
    if (asset.storage_bucket !== "public-media") {
      return null;
    }
    const explicitUrl = asset.public_url?.trim();
    if (explicitUrl) {
      try {
        const parsed = new URL(explicitUrl);
        if (parsed.protocol === "https:") {
          return parsed.toString();
        }
      } catch {
        return null;
      }
    }
    if (!path || path.includes("..") || !supabaseUrl) {
      return null;
    }
    try {
      const base = new URL(supabaseUrl).origin;
      const cleanPath = path.replace(/^\/+/, "");
      return `${base}/storage/v1/object/public/public-media/${cleanPath}`;
    } catch {
      return null;
    }
  }

  return null;
}

const APPROVED_SMOOBU_BOOKING_HOSTS = new Set([
  "booking.smoobu.com",
  "login.smoobu.com",
]);

/**
 * Validates that an external Smoobu booking link uses HTTPS and belongs
 * strictly to an approved Smoobu origin (no credentials, javascript:, or arbitrary hosts).
 */
export function sanitizeExternalBookingUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (!APPROVED_SMOOBU_BOOKING_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Builds an apartment-specific Smoobu booking URL from a verified property-level
 * Smoobu booking engine URL and an active external Smoobu accommodation ID.
 */
export function buildSmoobuApartmentBookingUrl(
  baseBookingUrl: string | null | undefined,
  externalApartmentId: string | null | undefined
): string | null {
  const safeBase = sanitizeExternalBookingUrl(baseBookingUrl);
  const aptId = externalApartmentId?.trim();
  if (!safeBase || !aptId || !/^[0-9A-Za-z_-]{1,64}$/.test(aptId)) {
    return null;
  }
  try {
    const parsed = new URL(safeBase);
    parsed.searchParams.set("apartmentId", aptId);
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Resolves the safe public CTA target for a property or room based on `bookingMode`.
 * - `smoobu_embed` routes to the internal `/booking` page with context params.
 * - `smoobu_link`:
 *   - Room-level CTA: uses explicit `roomBookingUrlOverride` (approved Smoobu host)
 *     OR auto-generated URL from `smoobuBookingUrl` + `verifiedSmoobuApartmentId`.
 *     If a room has NO verified Smoobu mapping or override, it safely falls back to
 *     `enquiry_only` so unmapped future rooms never advertise false instant booking.
 *   - Property-level CTA: routes directly to the verified HTTPS Smoobu URL.
 * - `enquiry_only` routes to `/contact?property=...&room=...#enquiry-form`.
 */
export function resolveBookingCtaTarget(input: {
  bookingMode: "enquiry_only" | "smoobu_link" | "smoobu_embed";
  propertySlug: string;
  roomSlug?: string | null;
  smoobuBookingUrl?: string | null;
  roomBookingUrlOverride?: string | null;
  verifiedSmoobuApartmentId?: string | null;
  smoobuEmbedUrl?: string | null;
  bookingCtaLabel?: string | null;
}): { href: string; isExternal: boolean; label: string } {
  const contextParams = new URLSearchParams();
  contextParams.set("property", input.propertySlug);
  if (input.roomSlug) {
    contextParams.set("room", input.roomSlug);
  }
  const enquiryHref = `/contact?${contextParams.toString()}#enquiry-form`;

  if (input.bookingMode === "smoobu_embed") {
    const safeEmbed = sanitizeExternalBookingUrl(input.smoobuEmbedUrl);
    if (safeEmbed) {
      return {
        href: `/booking?${contextParams.toString()}`,
        isExternal: false,
        label: input.roomSlug
          ? "Check Availability"
          : input.bookingCtaLabel?.trim() || "Book Your Stay",
      };
    }
  }

  if (input.bookingMode === "smoobu_link" || input.bookingMode === "smoobu_embed") {
    if (input.roomSlug) {
      const safeRoomUrl =
        sanitizeExternalBookingUrl(input.roomBookingUrlOverride) ??
        buildSmoobuApartmentBookingUrl(
          input.smoobuBookingUrl,
          input.verifiedSmoobuApartmentId
        );
      if (safeRoomUrl) {
        return {
          href: safeRoomUrl,
          isExternal: true,
          label: "Check Availability",
        };
      }
      // Unmapped future room -> honest enquiry-only fallback
      return {
        href: enquiryHref,
        isExternal: false,
        label: "Enquire About This Apartment",
      };
    }

    const safePropertyUrl = sanitizeExternalBookingUrl(input.smoobuBookingUrl);
    if (safePropertyUrl) {
      return {
        href: safePropertyUrl,
        isExternal: true,
        label: input.bookingCtaLabel?.trim() || "Book Your Stay",
      };
    }
  }

  return {
    href: enquiryHref,
    isExternal: false,
    label: input.roomSlug ? "Enquire About This Apartment" : "Enquire About Your Stay",
  };
}
