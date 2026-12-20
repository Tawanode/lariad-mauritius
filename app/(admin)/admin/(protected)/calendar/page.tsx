import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { getSmoobuCredentials } from "@/lib/integrations/smoobu/config";
import {
  getAdminReservationMetrics,
  listAdminReservations,
} from "@/lib/admin/reservations-repositories";
import { CalendarClient } from "@/components/admin/calendar/CalendarClient";

export const metadata: Metadata = {
  title: "Reservation Calendar",
};

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  await requireAdminSession({ module: "calendar" });
  const [data, metrics] = await Promise.all([
    listAdminReservations(),
    getAdminReservationMetrics(),
  ]);

  return (
    <CalendarClient
      items={data.items}
      properties={data.properties}
      rooms={data.rooms}
      units={data.units}
      todayTahiti={metrics.todayTahiti}
      lastSyncAt={metrics.lastSyncAt}
      lastSyncStatus={metrics.lastSyncStatus}
      credentialsConfigured={Boolean(getSmoobuCredentials())}
    />
  );
}
