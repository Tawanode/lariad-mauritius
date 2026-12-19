import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import {
  canCreateProperty,
  canDeleteProperty,
  canPublishContent,
} from "@/lib/auth/roles";
import { listAdminProperties } from "@/lib/admin/repositories";
import { PropertiesListClient } from "@/components/admin/properties/PropertiesListClient";

export const metadata: Metadata = {
  title: "Properties",
};

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireAdminSession({ module: "properties" });
  const params = await searchParams;
  const properties = await listAdminProperties(session);

  return (
    <PropertiesListClient
      initialProperties={properties}
      canCreate={canCreateProperty(session.profile.role)}
      canPublish={canPublishContent(session.profile)}
      canDelete={canDeleteProperty(session.profile.role)}
      initialStatusFilter={
        params.status === "published" ||
        params.status === "draft" ||
        params.status === "archived"
          ? params.status
          : "all"
      }
    />
  );
}
