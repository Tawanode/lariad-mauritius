import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminActivityLogs } from "@/lib/admin/phase3b-repositories";
import { ActivityLogsClient } from "@/components/admin/activity/ActivityLogsClient";

export const metadata: Metadata = { title: "Activity Logs" };

export default async function AdminActivityLogsPage() {
  await requireAdminSession({ module: "activity_logs" });
  const logs = await listAdminActivityLogs();
  return <ActivityLogsClient logs={logs} />;
}
