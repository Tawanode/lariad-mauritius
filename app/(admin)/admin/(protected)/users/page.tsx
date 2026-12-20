import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { isPlaceholderValue } from "@/lib/env";
import { listAdminUsersWithAccess } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { UsersManagerClient } from "@/components/admin/users/UsersManagerClient";

export const metadata: Metadata = { title: "Users & Permissions" };

export default async function AdminUsersPage() {
  const session = await requireAdminSession({ module: "users" });
  const [users, properties] = await Promise.all([
    listAdminUsersWithAccess(),
    listAdminProperties(session),
  ]);
  const secretRaw = process.env.SUPABASE_SECRET_KEY?.trim();
  return (
    <UsersManagerClient
      currentUserId={session.userId}
      initialUsers={users}
      properties={properties}
      secretKeyConfigured={Boolean(secretRaw && !isPlaceholderValue(secretRaw))}
    />
  );
}
