import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminExperienceById } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { ExperienceEditorClient } from "@/components/admin/experiences/ExperienceEditorClient";

export const metadata: Metadata = { title: "Edit Experience" };

export default async function EditExperiencePage({
  params,
}: {
  params: Promise<{ experienceId: string }>;
}) {
  const [{ experienceId }, session] = await Promise.all([
    params,
    requireAdminSession({ module: "experiences" }),
  ]);
  const [experience, properties] = await Promise.all([
    getAdminExperienceById(experienceId),
    listAdminProperties(session),
  ]);
  if (!experience) notFound();
  return (
    <ExperienceEditorClient
      mode="edit"
      initialExperience={experience}
      properties={properties}
      mediaLibrary={[]}
      isSuperAdmin={session.profile.role === "super_admin"}
    />
  );
}
