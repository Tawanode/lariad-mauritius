import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { canAccessModule } from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { listAdminReservations } from "@/lib/admin/reservations-repositories";
import { escapeCsvCell } from "@/lib/integrations/smoobu/reservation-normalizer";

export const dynamic = "force-dynamic";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(request: Request) {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  const { session } = sessionResult;
  if (!canAccessModule(session.profile.role, "reservations")) {
    return NextResponse.json(
      { error: "Forbidden." },
      { status: 403, headers: NO_CACHE_HEADERS }
    );
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const propertyId = (url.searchParams.get("propertyId") ?? "").trim();
  const roomCategoryId = (url.searchParams.get("roomCategoryId") ?? "").trim();
  const unitId = (url.searchParams.get("unitId") ?? "").trim();
  const channel = (url.searchParams.get("channel") ?? "").trim();
  const status = (url.searchParams.get("status") ?? "").trim();
  const dateFrom = (url.searchParams.get("dateFrom") ?? "").trim();
  const dateTo = (url.searchParams.get("dateTo") ?? "").trim();

  // listAdminReservations queries via the caller's session-scoped Supabase client (RLS enforced).
  const { items } = await listAdminReservations();

  const filtered = items.filter((item) => {
    if (propertyId && item.propertyId !== propertyId) return false;
    if (roomCategoryId && item.roomCategoryId !== roomCategoryId) return false;
    if (unitId && item.bookableUnitId !== unitId) return false;
    if (channel && item.sourceClassification !== channel) return false;
    if (status && item.status !== status) return false;
    if (dateFrom && item.departureDate < dateFrom) return false;
    if (dateTo && item.arrivalDate > dateTo) return false;
    if (q) {
      const hay = [
        item.externalReservationId,
        item.externalReference,
        item.guestName,
        item.propertyName,
        item.unitCode,
        item.unitName,
        item.channelName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const headers = [
    "External Reservation ID",
    "External Reference",
    "Status",
    "Source",
    "Channel",
    "Mapping Status",
    "Property",
    "Accommodation Category",
    "Unit Code",
    "Unit Name",
    "Arrival Date",
    "Departure Date",
    "Nights",
    "Adults",
    "Children",
    "Guest Name",
    "Gross Booked Value",
    "Currency",
    "Payment Status",
    "Last Synced (UTC)",
  ];

  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...filtered.map((r) =>
      [
        r.externalReservationId,
        r.externalReference,
        r.status,
        r.sourceClassification,
        r.channelName,
        r.mappingStatus,
        r.propertyName,
        r.roomCategoryName,
        r.unitCode,
        r.unitName,
        r.arrivalDate,
        r.departureDate,
        r.nights,
        r.adults,
        r.children,
        r.guestName,
        r.totalPrice,
        r.currency,
        r.paymentStatus,
        r.syncedAt,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  await writeActivityLog({
    actorId: session.userId,
    action: "reservations_exported_csv",
    entityType: "reservation",
    entityId: null,
    propertyId: propertyId || null,
    metadata: {
      rowCount: filtered.length,
      filtered: Boolean(q || propertyId || roomCategoryId || unitId || channel || status || dateFrom || dateTo),
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csvLines.join("\r\n"), {
    status: 200,
    headers: {
      ...NO_CACHE_HEADERS,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lescale-vanille-reservations-${stamp}.csv"`,
    },
  });
}
