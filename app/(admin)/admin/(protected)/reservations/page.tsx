import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { getSmoobuCredentials } from "@/lib/integrations/smoobu/config";
import {
  getAdminReservationMetrics,
  listAdminReservations,
} from "@/lib/admin/reservations-repositories";
import { ReservationsListClient } from "@/components/admin/reservations/ReservationsListClient";

export const metadata: Metadata = {
  title: "Reservations",
};

export const dynamic = "force-dynamic";

export default async function AdminReservationsPage() {
  const session = await requireAdminSession({ module: "reservations" });
  const [data, metrics] = await Promise.all([
    listAdminReservations(),
    getAdminReservationMetrics(),
  ]);

  return (
    <ReservationsListClient
      items={data.items}
      properties={data.properties}
      rooms={data.rooms}
      units={data.units}
      isSuperAdmin={session.profile.role === "super_admin"}
      lastSyncAt={metrics.lastSyncAt}
      lastSyncStatus={metrics.lastSyncStatus}
      credentialsConfigured={Boolean(getSmoobuCredentials())}
    />
  );
}
