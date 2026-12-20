import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminAmenitiesWithUsage } from "@/lib/admin/phase3b-repositories";
import { AmenitiesClient } from "@/components/admin/amenities/AmenitiesClient";

export const metadata: Metadata = { title: "Amenities" };

export default async function AdminAmenitiesPage() {
  const session = await requireAdminSession({ module: "amenities" });
  const amenities = await listAdminAmenitiesWithUsage();
  return (
    <AmenitiesClient
      initialAmenities={amenities}
      isSuperAdmin={session.profile.role === "super_admin"}
    />
  );
}
