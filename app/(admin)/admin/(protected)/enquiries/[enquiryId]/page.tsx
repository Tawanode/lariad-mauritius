import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminEnquiryById } from "@/lib/admin/phase3b-repositories";
import { EnquiryDetailClient } from "@/components/admin/enquiries/EnquiryDetailClient";

export const metadata: Metadata = { title: "Enquiry Details" };

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ enquiryId: string }>;
}) {
  const { enquiryId } = await params;
  const session = await requireAdminSession({ module: "enquiries" });
  const enquiry = await getAdminEnquiryById(session, enquiryId);
  if (!enquiry) notFound();
  return (
    <EnquiryDetailClient
      enquiry={enquiry}
      canEdit={
        session.profile.role === "super_admin" ||
        session.profile.role === "property_manager"
      }
    />
  );
}
