import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminNavigationManagerData } from "@/lib/admin/phase3b-repositories";
import { NavigationManagerClient } from "@/components/admin/navigation/NavigationManagerClient";

export const metadata: Metadata = { title: "Navigation" };

export default async function AdminNavigationPage() {
  await requireAdminSession({ module: "navigation" });
  const data = await getAdminNavigationManagerData();
  return (
    <NavigationManagerClient
      initialItems={data.items}
      hasUnpublishedChanges={data.hasUnpublishedChanges}
    />
  );
}
