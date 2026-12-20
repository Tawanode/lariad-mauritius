import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { listAdminCmsPages } from "@/lib/admin/cms-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { PagesListClient } from "@/components/admin/pages/PagesListClient";

export const dynamic = "force-dynamic";

export default async function AdminPagesPage() {
  const session = await requireAdminSession({ module: "pages" });
  const [pages, properties] = await Promise.all([
    listAdminCmsPages(),
    listAdminProperties(session),
  ]);

  return (
    <PagesListClient
      initialPages={pages}
      properties={properties.map((p) => ({ id: p.id, name: p.name }))}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
