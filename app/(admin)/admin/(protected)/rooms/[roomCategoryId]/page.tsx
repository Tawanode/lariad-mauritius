import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { canManageUnits, canPublishContent } from "@/lib/auth/roles";
import { getAdminRoomEditorData } from "@/lib/admin/repositories";
import { RoomEditorClient } from "@/components/admin/rooms/RoomEditorClient";

export const metadata: Metadata = {
  title: "Edit Accommodation",
};

export default async function EditRoomPage({
  params,
}: {
  params: Promise<{ roomCategoryId: string }>;
}) {
  const { roomCategoryId } = await params;
  const session = await requireAdminSession({ module: "rooms" });

  const data = await getAdminRoomEditorData(session, roomCategoryId);
  if (!data) notFound();

  return (
    <RoomEditorClient
      initialData={data}
      canPublish={canPublishContent(session.profile)}
      canManageUnits={canManageUnits(session.profile.role)}
    />
  );
}
