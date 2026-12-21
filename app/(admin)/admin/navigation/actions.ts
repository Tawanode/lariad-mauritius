"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { navigationItemInputSchema } from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

const navListSchema = z.array(navigationItemInputSchema).min(1);

export async function saveNavigationDraftAction(
  items: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can modify global navigation." };
  }
  const parsed = navListSchema.safeParse(items);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid navigation links." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("content_drafts").upsert(
    {
      entity_type: "navigation",
      entity_key: "global",
      property_id: null,
      draft_payload: { items: parsed.data },
      has_unpublished_changes: true,
      updated_by: sr.session.userId,
    },
    { onConflict: "entity_type,entity_key" }
  );
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "navigation_draft_saved",
    entityType: "navigation",
    metadata: { count: parsed.data.length },
  }).catch(() => {});
  revalidatePath("/admin/navigation");
  return { ok: true };
}

export async function publishNavigationAction(
  items: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can publish global navigation." };
  }
  const parsed = navListSchema.safeParse(items);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid navigation links." };
  }
  const supabase = await createSupabaseServerClient();

  // Replace navigation items atomically by location
  const { error: delError } = await supabase
    .from("navigation_items")
    .delete()
    .in("location", ["header", "footer_explore", "footer_legal"]);
  if (delError) return { ok: false, error: delError.message };

  const { error: insError } = await supabase.from("navigation_items").insert(
    parsed.data.map((item, idx) => ({
      location: item.location,
      label: item.label,
      href: item.href,
      sort_order: idx,
      is_visible: item.isVisible,
    }))
  );
  if (insError) return { ok: false, error: insError.message };

  await supabase
    .from("content_drafts")
    .update({ has_unpublished_changes: false, updated_by: sr.session.userId })
    .eq("entity_type", "navigation")
    .eq("entity_key", "global");

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "navigation_published",
    entityType: "navigation",
    metadata: { count: parsed.data.length },
  }).catch(() => {});

  invalidatePublishedContent();
  revalidatePath("/", "layout");
  revalidatePath("/admin/navigation");
  return { ok: true };
}
