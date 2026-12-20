import { requireAdminSession } from "@/lib/auth/session";
import {
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { NewPageClient } from "@/components/admin/pages/NewPageClient";

export const dynamic = "force-dynamic";

export default async function NewCmsPage() {
  const session = await requireAdminSession({ module: "pages" });
  const [properties, rooms] = await Promise.all([
    listAdminProperties(session),
    listAdminRoomCategories(session),
  ]);

  return (
    <NewPageClient
      properties={properties.map((p) => ({ id: p.id, name: p.name }))}
      rooms={rooms.map((r) => ({ id: r.id, name: r.name, propertyId: r.propertyId }))}
    />
  );
}
