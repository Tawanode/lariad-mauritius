import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import {
  listAdminMediaAssets,
  listAdminProperties,
  listAdminRoomCategories,
} from "@/lib/admin/repositories";
import { MediaLibraryClient } from "@/components/admin/media/MediaLibraryClient";

export const metadata: Metadata = {
  title: "Media Library",
};

export default async function AdminMediaPage() {
  const session = await requireAdminSession({ module: "media" });
  const [assets, properties, rooms] = await Promise.all([
    listAdminMediaAssets(session),
    listAdminProperties(session),
    listAdminRoomCategories(session),
  ]);

  return (
    <MediaLibraryClient
      initialAssets={assets}
      properties={properties}
      rooms={rooms}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
