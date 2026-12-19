import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminProperties } from "@/lib/admin/repositories";
import { RoomCreateForm } from "@/components/admin/rooms/RoomCreateForm";
import { PermissionDenied } from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = {
  title: "Add Accommodation",
};

export default async function NewRoomPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const session = await requireAdminSession({ module: "rooms" });
  const params = await searchParams;

  if (
    session.profile.role !== "super_admin" &&
    session.profile.role !== "property_manager"
  ) {
    return (
      <PermissionDenied
        title="Accommodation creation restricted"
        description="Only Super Admins and Property Managers can create new accommodation categories."
      />
    );
  }

  const properties = await listAdminProperties(session);

  return (
    <RoomCreateForm
      properties={properties}
      defaultPropertyId={params.propertyId}
    />
  );
}
