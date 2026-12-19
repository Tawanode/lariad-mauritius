import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canManageUnits } from "@/lib/auth/roles";
import {
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { BookableUnitForm } from "@/components/admin/units/BookableUnitForm";
import { PermissionDenied } from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = {
  title: "Add Bookable Unit",
};

export default async function NewBookableUnitPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string; roomCategoryId?: string }>;
}) {
  const session = await requireAdminSession({ module: "units" });
  const params = await searchParams;

  if (!canManageUnits(session.profile.role)) {
    return (
      <PermissionDenied
        title="Unit creation restricted"
        description="Only Super Admins and Property Managers can create physical bookable units."
      />
    );
  }

  const [properties, rooms] = await Promise.all([
    listAdminProperties(session),
    listAdminRoomCategories(session),
  ]);

  return (
    <BookableUnitForm
      mode="create"
      properties={properties}
      rooms={rooms}
      defaultPropertyId={params.propertyId}
      defaultRoomCategoryId={params.roomCategoryId}
    />
  );
}
