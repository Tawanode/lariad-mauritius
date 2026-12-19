import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { canDeleteProperty, canPublishContent } from "@/lib/auth/roles";
import { getAdminPropertyEditorData } from "@/lib/admin/repositories";
import { PropertyEditorClient } from "@/components/admin/properties/PropertyEditorClient";

export const metadata: Metadata = {
  title: "Edit Property",
};

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;
  const session = await requireAdminSession({
    module: "properties",
    propertyId,
  });

  const data = await getAdminPropertyEditorData(session, propertyId);
  if (!data) notFound();

  return (
    <PropertyEditorClient
      initialData={data}
      isSuperAdmin={session.profile.role === "super_admin"}
      canPublish={canPublishContent(session.profile)}
      canDelete={canDeleteProperty(session.profile.role)}
      canManageRooms={
        session.profile.role === "super_admin" ||
        session.profile.role === "property_manager"
      }
    />
  );
}
