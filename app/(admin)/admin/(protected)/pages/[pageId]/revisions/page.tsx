import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import {
  getAdminCmsPageDetail,
  listAdminCmsRevisions,
} from "@/lib/admin/cms-repositories";
import { PageRevisionsClient } from "@/components/admin/pages/PageRevisionsClient";

export const dynamic = "force-dynamic";

export default async function PageRevisionsPage({
  params,
}: {
  params: Promise<{ pageId: string }>;
}) {
  await requireAdminSession({ module: "pages" });
  const { pageId } = await params;

  const [detail, revisions] = await Promise.all([
    getAdminCmsPageDetail(pageId),
    listAdminCmsRevisions(pageId),
  ]);

  if (!detail) notFound();

  return (
    <PageRevisionsClient
      pageId={detail.id}
      pageTitle={detail.title}
      publishedSnapshot={detail.publishedSnapshot}
      revisions={revisions}
    />
  );
}
