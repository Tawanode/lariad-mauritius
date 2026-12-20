import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminSiteSettingsData } from "@/lib/admin/phase3b-repositories";
import { listAdminMediaAssets, listAdminProperties } from "@/lib/admin/repositories";
import { SettingsClient } from "@/components/admin/settings/SettingsClient";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const session = await requireAdminSession({ module: "settings" });
  const [settings, properties, mediaLibrary] = await Promise.all([
    getAdminSiteSettingsData(),
    listAdminProperties(session),
    listAdminMediaAssets(session),
  ]);
  return (
    <SettingsClient
      initialSettings={settings}
      properties={properties}
      mediaLibrary={mediaLibrary}
    />
  );
}
