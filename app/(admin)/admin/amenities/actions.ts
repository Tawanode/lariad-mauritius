"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { amenityInputSchema } from "@/lib/admin/phase3b-validation";
import { uuidSchema } from "@/lib/admin/validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateAmenityPaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/amenities");
  revalidatePath("/admin/properties");
  revalidatePath("/admin/rooms");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/rooms");
}

export async function createAmenityAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can add global amenities." };
  }
  const parsed = amenityInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid amenity." };
  }
  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("amenities")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      category: parsed.data.category,
      icon_key: parsed.data.iconKey,
      scope: parsed.data.scope,
      is_archived: false,
    })
    .select("id")
    .single();
  if (error || !created) {
    if (error?.code === "23505") {
      return { ok: false, error: `Amenity slug "${parsed.data.slug}" already exists.` };
    }
    return { ok: false, error: error?.message ?? "Failed to create amenity." };
  }
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "amenity_created",
    entityType: "amenity",
    entityId: created.id,
    metadata: { slug: parsed.data.slug },
  }).catch(() => {});
  revalidateAmenityPaths();
  return { ok: true, data: { id: created.id } };
}

export async function updateAmenityAction(
  amenityId: string,
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can update global amenities." };
  }
  if (!uuidSchema.safeParse(amenityId).success) return { ok: false, error: "Invalid amenity ID." };
  const parsed = amenityInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid amenity." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("amenities")
    .update({
      name: parsed.data.name,
      slug: parsed.data.slug,
      category: parsed.data.category,
      icon_key: parsed.data.iconKey,
      scope: parsed.data.scope,
    })
    .eq("id", amenityId);
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: `Amenity slug "${parsed.data.slug}" already exists.` };
    }
    return { ok: false, error: error.message };
  }
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "amenity_updated",
    entityType: "amenity",
    entityId: amenityId,
    metadata: { slug: parsed.data.slug },
  }).catch(() => {});
  revalidateAmenityPaths();
  return { ok: true };
}

export async function setAmenityArchivedAction(
  amenityId: string,
  archived: boolean
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can archive global amenities." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("amenities")
    .update({ is_archived: archived })
    .eq("id", amenityId);
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: archived ? "amenity_archived" : "amenity_restored",
    entityType: "amenity",
    entityId: amenityId,
  }).catch(() => {});
  revalidateAmenityPaths();
  return { ok: true };
}

export async function deleteAmenityAction(amenityId: string): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can delete amenities." };
  }
  const supabase = await createSupabaseServerClient();
  const [pRes, rRes] = await Promise.all([
    supabase
      .from("property_amenities")
      .select("amenity_id", { count: "exact", head: true })
      .eq("amenity_id", amenityId),
    supabase
      .from("room_category_amenities")
      .select("amenity_id", { count: "exact", head: true })
      .eq("amenity_id", amenityId),
  ]);
  const total = (pRes.count ?? 0) + (rRes.count ?? 0);
  if (total > 0) {
    return {
      ok: false,
      error: `Cannot delete: assigned to ${pRes.count ?? 0} propert(ies) and ${rRes.count ?? 0} room(s). Archive it or remove assignments first.`,
    };
  }
  const { error } = await supabase.from("amenities").delete().eq("id", amenityId);
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "amenity_deleted",
    entityType: "amenity",
    entityId: amenityId,
  }).catch(() => {});
  revalidateAmenityPaths();
  return { ok: true };
}
