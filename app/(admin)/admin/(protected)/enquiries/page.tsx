import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { listAdminEnquiries } from "@/lib/admin/phase3b-repositories";
import { EnquiriesClient } from "@/components/admin/enquiries/EnquiriesClient";

export const metadata: Metadata = { title: "Enquiries" };

export default async function AdminEnquiriesPage() {
  const session = await requireAdminSession({ module: "enquiries" });
  const enquiries = await listAdminEnquiries(session);
  return <EnquiriesClient enquiries={enquiries} />;
}
