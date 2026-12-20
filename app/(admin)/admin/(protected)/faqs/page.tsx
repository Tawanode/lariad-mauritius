import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { listAdminFaqs } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { FaqsClient } from "@/components/admin/faqs/FaqsClient";

export const metadata: Metadata = { title: "FAQs" };

export default async function AdminFaqsPage() {
  const session = await requireAdminSession({ module: "faqs" });
  const [faqs, properties] = await Promise.all([
    listAdminFaqs(session),
    listAdminProperties(session),
  ]);
  return (
    <FaqsClient
      initialFaqs={faqs}
      properties={properties}
      isSuperAdmin={session.profile.role === "super_admin"}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
