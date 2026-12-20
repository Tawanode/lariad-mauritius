"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAdminSession } from "@/lib/auth/session";
import { canAssignRole, canManageAdmins } from "@/lib/auth/roles";
import { isPlaceholderValue } from "@/lib/env";
import { writeActivityLog } from "@/lib/auth/audit";
import {
  adminUserUpdateSchema,
  inviteAdminInputSchema,
} from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

export async function updateAdminUserAction(
  targetUserId: string,
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canManageAdmins(sr.session.profile.role)) {
    return { ok: false, error: "Only Super Admins can manage administrator permissions." };
  }
  if (!canAssignRole(sr.session.profile, targetUserId)) {
    return {
      ok: false,
      error: "Administrators cannot modify their own role, active status, or publish rights.",
    };
  }
  const parsed = adminUserUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const supabase = await createSupabaseServerClient();
  const { error: upError } = await supabase
    .from("admin_users")
    .update({
      role: d.role,
      is_active: d.isActive,
      can_publish: d.role === "super_admin" || d.role === "property_manager" ? true : d.canPublish,
    })
    .eq("id", targetUserId);

  if (upError) return { ok: false, error: upError.message };

  await supabase
    .from("user_property_access")
    .delete()
    .eq("admin_user_id", targetUserId);

  if (d.role !== "super_admin" && d.assignedPropertyIds.length > 0) {
    await supabase.from("user_property_access").insert(
      d.assignedPropertyIds.map((pid) => ({
        admin_user_id: targetUserId,
        property_id: pid,
        granted_by: sr.session.userId,
      }))
    );
  }

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "admin_user_updated",
    entityType: "admin_user",
    entityId: targetUserId,
    metadata: {
      role: d.role,
      is_active: d.isActive,
      assigned_property_count: d.assignedPropertyIds.length,
    },
  }).catch(() => {});

  revalidatePath("/admin/users");
  return { ok: true };
}

export async function inviteAdminUserAction(
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canManageAdmins(sr.session.profile.role)) {
    return { ok: false, error: "Only Super Admins can invite administrators." };
  }

  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!secretKey || isPlaceholderValue(secretKey)) {
    return {
      ok: false,
      error:
        "SUPABASE_SECRET_KEY is not configured yet. Inviting new administrators requires privileged server-side Supabase Auth credentials. Configure SUPABASE_SECRET_KEY first.",
    };
  }

  const parsed = inviteAdminInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid invitation." };
  const d = parsed.data;

  const adminOrigin =
    (process.env.NEXT_PUBLIC_ADMIN_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "").replace(/\/+$/, "");
  const adminClient = createSupabaseAdminClient();
  const { data: inviteData, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(d.email, {
      redirectTo: `${adminOrigin}/admin/auth/callback?next=/admin/reset-password`,
    });

  if (inviteError || !inviteData.user) {
    return {
      ok: false,
      error: inviteError?.message ?? "Failed to send invitation.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error: profileError } = await supabase.from("admin_users").insert({
    id: inviteData.user.id,
    email: d.email,
    full_name: d.fullName,
    role: d.role,
    is_active: true,
    can_publish:
      d.role === "super_admin" || d.role === "property_manager" ? true : d.canPublish,
  });

  if (profileError) {
    return { ok: false, error: profileError.message };
  }

  if (d.role !== "super_admin" && d.assignedPropertyIds.length > 0) {
    await supabase.from("user_property_access").insert(
      d.assignedPropertyIds.map((pid) => ({
        admin_user_id: inviteData.user.id,
        property_id: pid,
        granted_by: sr.session.userId,
      }))
    );
  }

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "admin_user_invited",
    entityType: "admin_user",
    entityId: inviteData.user.id,
    metadata: { role: d.role },
  }).catch(() => {});

  revalidatePath("/admin/users");
  return { ok: true };
}
