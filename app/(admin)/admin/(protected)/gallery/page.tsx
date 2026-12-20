import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { getAdminGalleryManagerData } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { GalleryManagerClient } from "@/components/admin/gallery/GalleryManagerClient";

export const metadata: Metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  const session = await requireAdminSession({ module: "gallery" });
  const [galleryData, properties] = await Promise.all([
    getAdminGalleryManagerData(session),
    listAdminProperties(session),
  ]);
  return (
    <GalleryManagerClient
      initialCategories={galleryData.categories}
      initialItems={galleryData.items}
      properties={properties}
      mediaLibrary={[]}
      isSuperAdmin={session.profile.role === "super_admin"}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
