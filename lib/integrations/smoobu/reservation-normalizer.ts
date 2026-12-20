/**
 * Pure, Workers- & Node-compatible reservation normalization, out-of-order
 * protection, CSV formula escaping, and Tahiti-timezone metrics helpers.
 * Zero `@/` aliases so Node `--test` imports directly.
 */

export type SourceClassification =
  | "booking_com"
  | "direct_website"
  | "manual"
  | "airbnb"
  | "other_channel"
  | "unknown";

export type NormalizedReservationStatus =
  | "confirmed"
  | "modified"
  | "cancelled"
  | "blocked"
  | "deleted";

export interface NormalizedSmoobuReservation {
  externalReservationId: string;
  externalReference: string | null;
  externalAccommodationId: string | null;
  channelId: string | null;
  channelName: string | null;
  sourceClassification: SourceClassification;
  status: NormalizedReservationStatus;
  arrivalDate: string;
  departureDate: string;
  arrivalTime: string | null;
  departureTime: string | null;
  adults: number | null;
  children: number | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  guestLanguage: string | null;
  specialRequests: string | null;
  totalPrice: number | null;
  currency: string | null;
  commissionIncluded: number | null;
  prepaymentAmount: number | null;
  paymentStatus: string | null;
  externalCreatedAt: string | null;
  externalUpdatedAt: string | null;
  isDeletedExternally: boolean;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanText(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

function toIsoTimestamp(value: unknown): string | null {
  const s = cleanText(value, 64);
  if (!s) return null;
  const normalized = s.includes("T") ? s : s.replace(" ", "T");
  const withZone = /Z|[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : `${normalized}Z`;
  const d = new Date(withZone);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function classifyBookingSource(
  channelName?: string | null,
  bookingType?: string | null
): SourceClassification {
  const combined = `${channelName ?? ""} ${bookingType ?? ""}`.toLowerCase();
  if (combined.includes("blocked")) {
    return "unknown";
  }
  if (combined.includes("booking.com") || combined.includes("bookingcom")) {
    return "booking_com";
  }
  if (combined.includes("airbnb")) {
    return "airbnb";
  }
  if (
    combined.includes("website") ||
    combined.includes("homepage") ||
    combined.includes("booking engine") ||
    combined.includes("smoobu")
  ) {
    return "direct_website";
  }
  if (
    combined.includes("direct") ||
    combined.includes("manual") ||
    combined.includes("phone") ||
    combined.includes("walk")
  ) {
    return "manual";
  }
  if (combined.trim().length > 0 && !combined.includes("unknown")) {
    return "other_channel";
  }
  return "unknown";
}

function derivePaymentStatus(raw: Record<string, unknown>): string | null {
  const paidFlag = raw["price-paid"];
  const prepayPaid = raw["prepayment-paid"];
  if (paidFlag === true || paidFlag === 1 || paidFlag === "1") return "paid";
  if (prepayPaid === true || prepayPaid === 1 || prepayPaid === "1") return "deposit_paid";
  if (paidFlag === false || paidFlag === 0 || paidFlag === "0") return "unpaid";
  return null;
}

function extractCurrency(raw: Record<string, unknown>): string | null {
  const top = cleanText(raw.currency, 10)?.toUpperCase();
  if (top) return top;
  if (Array.isArray(raw.priceElements)) {
    for (const el of raw.priceElements) {
      if (el && typeof el === "object") {
        const code = cleanText((el as Record<string, unknown>).currencyCode, 10)?.toUpperCase();
        if (code) return code;
      }
    }
  }
  return null;
}

/**
 * Normalizes a Smoobu booking JSON record into our typed internal model.
 * Never fabricates missing guest data or turns null financial values into 0.
 */
export function normalizeSmoobuReservation(
  rawInput: Record<string, unknown>,
  options?: { eventAction?: string | null }
): NormalizedSmoobuReservation | null {
  const externalReservationId = rawInput.id != null ? String(rawInput.id).trim() : "";
  if (!externalReservationId) return null;

  const arrivalDate = cleanText(rawInput.arrival, 10);
  const departureDate = cleanText(rawInput.departure, 10);
  if (!arrivalDate || !departureDate || !ISO_DATE_RE.test(arrivalDate) || !ISO_DATE_RE.test(departureDate)) {
    return null;
  }
  if (departureDate < arrivalDate) {
    return null;
  }

  const bookingType = cleanText(rawInput.type, 80);
  const channelObj =
    rawInput.channel && typeof rawInput.channel === "object"
      ? (rawInput.channel as Record<string, unknown>)
      : null;
  const channelIdRaw = channelObj?.channel_id ?? channelObj?.id;
  const channelId = channelIdRaw != null ? String(channelIdRaw) : null;
  const channelName = cleanText(channelObj?.name, 120) ?? bookingType;

  const isDeleted = options?.eventAction === "deleteReservation";
  const isCancelled =
    Boolean(rawInput.cancelled) ||
    bookingType?.toLowerCase() === "cancellation" ||
    options?.eventAction === "cancelReservation";
  const isBlocked =
    Boolean(rawInput["is-blocked-booking"]) ||
    bookingType?.toLowerCase().includes("blocked") === true ||
    channelName?.toLowerCase().includes("blocked") === true;

  let status: NormalizedReservationStatus = "confirmed";
  if (isDeleted) status = "deleted";
  else if (isCancelled) status = "cancelled";
  else if (isBlocked) status = "blocked";
  else if (
    options?.eventAction === "updateReservation" ||
    bookingType?.toLowerCase().includes("modification") === true
  ) {
    status = "modified";
  }

  const aptObj =
    rawInput.apartment && typeof rawInput.apartment === "object"
      ? (rawInput.apartment as Record<string, unknown>)
      : null;
  const externalAccommodationId =
    aptObj?.id != null ? String(aptObj.id).trim() : null;

  const firstLast = [cleanText(rawInput.firstname, 100), cleanText(rawInput.lastname, 100)]
    .filter(Boolean)
    .join(" ")
    .trim();
  const guestName = cleanText(rawInput["guest-name"], 160) ?? (firstLast || null);

  return {
    externalReservationId,
    externalReference: cleanText(rawInput["reference-id"], 120),
    externalAccommodationId,
    channelId,
    channelName,
    sourceClassification: classifyBookingSource(channelName, bookingType),
    status,
    arrivalDate,
    departureDate,
    arrivalTime: cleanText(rawInput["check-in"], 20),
    departureTime: cleanText(rawInput["check-out"], 20),
    adults: toFiniteNumber(rawInput.adults),
    children: toFiniteNumber(rawInput.children),
    guestName,
    guestEmail: cleanText(rawInput.email, 200),
    guestPhone: cleanText(rawInput.phone, 60),
    guestLanguage: cleanText(rawInput.language, 20),
    specialRequests: cleanText(rawInput.notice, 1000),
    totalPrice: toFiniteNumber(rawInput.price),
    currency: extractCurrency(rawInput),
    commissionIncluded: toFiniteNumber(rawInput["commission-included"]),
    prepaymentAmount: toFiniteNumber(rawInput.prepayment),
    paymentStatus: derivePaymentStatus(rawInput),
    externalCreatedAt: toIsoTimestamp(rawInput["created-at"]),
    externalUpdatedAt:
      toIsoTimestamp(rawInput.modifiedAt) ??
      toIsoTimestamp(rawInput["modified-at"]) ??
      toIsoTimestamp(rawInput["updated-at"]),
    isDeletedExternally: isDeleted,
  };
}

/**
 * Out-of-order protection:
 * 1. Never resurrect a locally cancelled/deleted reservation with an older confirmed/modified payload.
 * 2. When both timestamps exist, reject older external snapshots.
 */
export function shouldApplyExternalUpdate(
  existing: {
    status: NormalizedReservationStatus;
    externalUpdatedAt: string | null;
  } | null,
  incoming: {
    status: NormalizedReservationStatus;
    externalUpdatedAt: string | null;
  }
): { apply: boolean; reason: string } {
  if (!existing) return { apply: true, reason: "new_record" };

  if (existing.externalUpdatedAt && incoming.externalUpdatedAt) {
    const existingMs = new Date(existing.externalUpdatedAt).getTime();
    const incomingMs = new Date(incoming.externalUpdatedAt).getTime();
    if (!Number.isNaN(existingMs) && !Number.isNaN(incomingMs) && incomingMs < existingMs) {
      return { apply: false, reason: "stale_external_timestamp" };
    }
  }

  const existingTerminal = existing.status === "cancelled" || existing.status === "deleted";
  const incomingActive = incoming.status === "confirmed" || incoming.status === "modified";
  if (existingTerminal && incomingActive) {
    if (!incoming.externalUpdatedAt || !existing.externalUpdatedAt) {
      return { apply: false, reason: "prevent_resurrection_without_newer_timestamp" };
    }
    if (
      new Date(incoming.externalUpdatedAt).getTime() <=
      new Date(existing.externalUpdatedAt).getTime()
    ) {
      return { apply: false, reason: "prevent_resurrection_of_terminal_status" };
    }
  }

  return { apply: true, reason: "up_to_date" };
}

export function buildWebhookEventKey(params: {
  action: string;
  externalResourceId?: string | null;
  externalUpdatedAt?: string | null;
}): string {
  const action = params.action.trim().toLowerCase();
  const resId = (params.externalResourceId ?? "none").trim();
  const mod = (params.externalUpdatedAt ?? "no-ts").trim();
  return `${action}:${resId}:${mod}`;
}

/**
 * Protects CSV exports from spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Returns today's YYYY-MM-DD in Pacific/Tahiti (UTC-10, no DST).
 */
export function getPropertyTodayIso(timezone = "Pacific/Tahiti", now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export interface ReservationMetricInput {
  status: NormalizedReservationStatus;
  arrivalDate: string;
  departureDate: string;
  totalPrice: number | null;
  currency: string | null;
  sourceClassification: SourceClassification;
  mappingStatus: "mapped" | "unmapped" | "mismatch";
}

export function computeReservationMetrics(
  rows: ReservationMetricInput[],
  todayIso: string,
  mappedActiveUnitCount: number
) {
  let arrivalsToday = 0;
  let departuresToday = 0;
  let currentlyStaying = 0;
  let upcomingConfirmed = 0;
  let confirmedCount = 0;
  let blockedCount = 0;
  let cancelledCount = 0;
  let unresolvedMappings = 0;
  const byChannel: Record<string, number> = {};
  const grossBookedByCurrency: Record<string, number> = {};
  let occupiedNightsToday = 0;

  for (const r of rows) {
    if (r.mappingStatus !== "mapped" && r.status !== "cancelled" && r.status !== "deleted") {
      unresolvedMappings += 1;
    }

    if (r.status === "cancelled" || r.status === "deleted") {
      cancelledCount += 1;
      continue;
    }

    if (r.status === "blocked") {
      blockedCount += 1;
      continue;
    }

    confirmedCount += 1;
    byChannel[r.sourceClassification] = (byChannel[r.sourceClassification] ?? 0) + 1;

    if (r.arrivalDate === todayIso) arrivalsToday += 1;
    if (r.departureDate === todayIso) departuresToday += 1;
    // Stay-night convention: arrival inclusive, departure exclusive
    if (r.arrivalDate <= todayIso && todayIso < r.departureDate) {
      currentlyStaying += 1;
      if (r.mappingStatus === "mapped") occupiedNightsToday += 1;
    }
    if (r.arrivalDate > todayIso) upcomingConfirmed += 1;

    if (r.totalPrice !== null && r.currency) {
      const cur = r.currency.toUpperCase();
      grossBookedByCurrency[cur] =
        (grossBookedByCurrency[cur] ?? 0) + r.totalPrice;
    }
  }

  const occupancyPctToday =
    mappedActiveUnitCount > 0
      ? Math.round((occupiedNightsToday / mappedActiveUnitCount) * 100)
      : null;

  return {
    arrivalsToday,
    departuresToday,
    currentlyStaying,
    upcomingConfirmed,
    confirmedCount,
    blockedCount,
    cancelledCount,
    unresolvedMappings,
    byChannel,
    grossBookedByCurrency,
    occupancyPctToday,
  };
}
