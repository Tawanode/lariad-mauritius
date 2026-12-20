import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminReservationDetail } from "@/lib/admin/reservations-repositories";
import { ReservationDetailClient } from "@/components/admin/reservations/ReservationDetailClient";

export const metadata: Metadata = {
  title: "Reservation Detail",
};

export const dynamic = "force-dynamic";

export default async function AdminReservationDetailPage({
  params,
}: {
  params: Promise<{ reservationId: string }>;
}) {
  const session = await requireAdminSession({ module: "reservations" });
  const { reservationId } = await params;

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      reservationId
    );
  if (!isUuid) notFound();

  const detail = await getAdminReservationDetail(reservationId);
  if (!detail) notFound();

  const canAddNotes =
    session.profile.role === "super_admin" ||
    session.profile.role === "property_manager";

  return <ReservationDetailClient detail={detail} canAddNotes={canAddNotes} />;
}
