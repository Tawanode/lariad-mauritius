import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { getAdminGalleryManagerData } from "@/lib/admin/phase3b-repositories";
import { listAdminMediaAssets, listAdminProperties } from "@/lib/admin/repositories";
import { GalleryManagerClient } from "@/components/admin/gallery/GalleryManagerClient";

export const metadata: Metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  const session = await requireAdminSession({ module: "gallery" });
  const [galleryData, properties, mediaLibrary] = await Promise.all([
    getAdminGalleryManagerData(session),
    listAdminProperties(session),
    listAdminMediaAssets(session),
  ]);
  return (
    <GalleryManagerClient
      initialCategories={galleryData.categories}
      initialItems={galleryData.items}
      properties={properties}
      mediaLibrary={mediaLibrary}
      isSuperAdmin={session.profile.role === "super_admin"}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
