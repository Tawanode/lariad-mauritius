import { requireAdminSession } from "@/lib/auth/session";
import { getAdminIntegrationsDashboardData } from "@/lib/admin/integrations-repositories";
import { listSyncMonitoringData } from "@/lib/admin/reservations-repositories";
import { IntegrationsClient } from "@/components/admin/integrations/IntegrationsClient";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  await requireAdminSession({ module: "integrations" });
  const [data, syncMonitoring] = await Promise.all([
    getAdminIntegrationsDashboardData(),
    listSyncMonitoringData(),
  ]);
  return <IntegrationsClient data={data} syncMonitoring={syncMonitoring} />;
}
