import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminMediaAssets, listAdminProperties } from "@/lib/admin/repositories";
import { ExperienceEditorClient } from "@/components/admin/experiences/ExperienceEditorClient";
import { PermissionDenied } from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = { title: "Add Experience" };

export default async function NewExperiencePage() {
  const session = await requireAdminSession({ module: "experiences" });
  if (session.profile.role !== "super_admin") {
    return <PermissionDenied title="Only Super Admins can create global experiences" />;
  }
  const [properties, mediaLibrary] = await Promise.all([
    listAdminProperties(session),
    listAdminMediaAssets(session),
  ]);
  return (
    <ExperienceEditorClient
      mode="create"
      properties={properties}
      mediaLibrary={mediaLibrary}
      isSuperAdmin
    />
  );
}
