import { requireAdminSession } from "@/lib/auth/session";
import { getAdminIntegrationsDashboardData } from "@/lib/admin/integrations-repositories";
import { IntegrationsClient } from "@/components/admin/integrations/IntegrationsClient";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  await requireAdminSession({ module: "integrations" });
  const data = await getAdminIntegrationsDashboardData();
  return <IntegrationsClient data={data} />;
}
