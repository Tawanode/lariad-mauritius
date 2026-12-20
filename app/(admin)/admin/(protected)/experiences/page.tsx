import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminExperiences } from "@/lib/admin/phase3b-repositories";
import { ExperiencesListClient } from "@/components/admin/experiences/ExperiencesListClient";

export const metadata: Metadata = { title: "Experiences" };

export default async function AdminExperiencesPage() {
  const session = await requireAdminSession({ module: "experiences" });
  const experiences = await listAdminExperiences();
  return (
    <ExperiencesListClient
      initialExperiences={experiences}
      isSuperAdmin={session.profile.role === "super_admin"}
    />
  );
}
