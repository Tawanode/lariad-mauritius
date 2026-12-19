import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import {
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { RoomsListClient } from "@/components/admin/rooms/RoomsListClient";

export const metadata: Metadata = {
  title: "Accommodation",
};

export default async function AdminRoomsPage() {
  const session = await requireAdminSession({ module: "rooms" });
  const [rooms, properties] = await Promise.all([
    listAdminRoomCategories(session),
    listAdminProperties(session),
  ]);

  return (
    <RoomsListClient
      initialRooms={rooms}
      properties={properties}
      canCreate={
        session.profile.role === "super_admin" ||
        session.profile.role === "property_manager"
      }
      canPublish={canPublishContent(session.profile)}
    />
  );
}
