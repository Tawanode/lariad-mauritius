import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canManageUnits } from "@/lib/auth/roles";
import {
  listAdminBookableUnits,
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { UnitsListClient } from "@/components/admin/units/UnitsListClient";

export const metadata: Metadata = {
  title: "Bookable Units",
};

export default async function AdminUnitsPage() {
  const session = await requireAdminSession({ module: "units" });
  const [units, properties, rooms] = await Promise.all([
    listAdminBookableUnits(session),
    listAdminProperties(session),
    listAdminRoomCategories(session),
  ]);

  return (
    <UnitsListClient
      initialUnits={units}
      properties={properties}
      rooms={rooms}
      canManage={canManageUnits(session.profile.role)}
    />
  );
}
