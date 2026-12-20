import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { getAdminSeoManagerData } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { SeoManagerClient } from "@/components/admin/seo/SeoManagerClient";

export const metadata: Metadata = { title: "SEO Manager" };

export default async function AdminSeoPage() {
  const session = await requireAdminSession({ module: "seo" });
  const [seoData, properties] = await Promise.all([
    getAdminSeoManagerData(session),
    listAdminProperties(session),
  ]);
  return (
    <SeoManagerClient
      rows={seoData.rows}
      redirects={seoData.redirects}
      duplicateTitles={seoData.duplicateTitles}
      duplicateDescriptions={seoData.duplicateDescriptions}
      missingAltMediaCount={seoData.missingAltMediaCount}
      sitemapPaths={seoData.sitemapPaths}
      properties={properties}
      mediaLibrary={[]}
      isSuperAdmin={session.profile.role === "super_admin"}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
