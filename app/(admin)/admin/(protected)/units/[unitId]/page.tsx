import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { canManageUnits } from "@/lib/auth/roles";
import {
  getAdminBookableUnitById,
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { BookableUnitForm } from "@/components/admin/units/BookableUnitForm";
import { PermissionDenied } from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = {
  title: "Edit Bookable Unit",
};

export default async function EditBookableUnitPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const session = await requireAdminSession({ module: "units" });

  if (!canManageUnits(session.profile.role)) {
    return (
      <PermissionDenied
        title="Unit editing restricted"
        description="Operations viewers have read-only access to bookable units."
      />
    );
  }

  const [unit, properties, rooms] = await Promise.all([
    getAdminBookableUnitById(session, unitId),
    listAdminProperties(session),
    listAdminRoomCategories(session),
  ]);

  if (!unit) notFound();

  return (
    <BookableUnitForm
      mode="edit"
      properties={properties}
      rooms={rooms}
      initialUnit={unit}
    />
  );
}
