import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  canAccessModule,
  canAccessProperty,
  isValidAdminRole,
} from "@/lib/auth/roles";
import type { AdminModule, AdminRole, AdminSession } from "@/types/auth";

export type AdminSessionResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "inactive"; email: string }
  | { status: "unauthorized"; email: string }
  | { status: "authenticated"; session: AdminSession };

/**
 * Verifies the current Supabase Auth session server-side using `getUser()`
 * and loads the authoritative role & property scope from `public.admin_users`
 * and `public.user_property_access` (NEVER from user-editable `user_metadata`).
 *
 * Memoized strictly per server request via React `cache()` so layout, page,
 * and helper calls within one render share a single verified check without
 * ever caching sessions across requests or users.
 */
export const getAdminSession = cache(async (): Promise<AdminSessionResult> => {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured" };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return { status: "unauthenticated" };
  }

  const { data: adminRow, error: profileError } = await supabase
    .from("admin_users")
    .select("id, email, full_name, role, is_active, can_publish, last_login_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !adminRow || !isValidAdminRole(adminRow.role)) {
    return { status: "unauthorized", email: user.email };
  }

  if (!adminRow.is_active) {
    return { status: "inactive", email: adminRow.email };
  }

  let assignedPropertyIds: string[] = [];
  if (adminRow.role !== "super_admin") {
    const { data: assignments } = await supabase
      .from("user_property_access")
      .select("property_id")
      .eq("admin_user_id", user.id);

    assignedPropertyIds = (assignments ?? []).map(
      (row: { property_id: string }) => row.property_id
    );
  }

  return {
    status: "authenticated",
    session: {
      userId: user.id,
      email: adminRow.email,
      profile: {
        id: adminRow.id,
        email: adminRow.email,
        fullName: adminRow.full_name,
        role: adminRow.role as AdminRole,
        isActive: adminRow.is_active,
        canPublish: adminRow.can_publish,
        lastLoginAt: adminRow.last_login_at,
      },
      assignedPropertyIds,
    },
  };
});

interface RequireAdminOptions {
  module?: AdminModule;
  propertyId?: string;
}

export async function requireAdminSession(
  options: RequireAdminOptions = {}
): Promise<AdminSession> {
  const result = await getAdminSession();

  if (result.status === "unconfigured") {
    redirect("/admin/login?reason=not_configured");
  }
  if (result.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (result.status === "inactive") {
    redirect("/admin/login?reason=account_deactivated");
  }
  if (result.status === "unauthorized") {
    redirect("/admin/login?reason=unauthorized");
  }

  const { session } = result;

  if (options.module && !canAccessModule(session.profile.role, options.module)) {
    redirect("/admin?reason=forbidden");
  }

  if (
    options.propertyId &&
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      options.propertyId,
      session.profile.isActive
    )
  ) {
    redirect("/admin?reason=property_forbidden");
  }

  return session;
}
