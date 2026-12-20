import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminExperienceById } from "@/lib/admin/phase3b-repositories";
import { listAdminMediaAssets, listAdminProperties } from "@/lib/admin/repositories";
import { ExperienceEditorClient } from "@/components/admin/experiences/ExperienceEditorClient";

export const metadata: Metadata = { title: "Edit Experience" };

export default async function EditExperiencePage({
  params,
}: {
  params: Promise<{ experienceId: string }>;
}) {
  const { experienceId } = await params;
  const session = await requireAdminSession({ module: "experiences" });
  const [experience, properties, mediaLibrary] = await Promise.all([
    getAdminExperienceById(experienceId),
    listAdminProperties(session),
    listAdminMediaAssets(session),
  ]);
  if (!experience) notFound();
  return (
    <ExperienceEditorClient
      mode="edit"
      initialExperience={experience}
      properties={properties}
      mediaLibrary={mediaLibrary}
      isSuperAdmin={session.profile.role === "super_admin"}
    />
  );
}
