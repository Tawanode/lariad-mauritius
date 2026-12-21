"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  canAccessProperty,
  canMutateContent,
  canPublishContent,
} from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";
import {
  galleryCategoryInputSchema,
  galleryItemInputSchema,
} from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateGalleryPaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  revalidatePath("/properties");
}

export async function createGalleryCategoryAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can create gallery categories." };
  }
  const parsed = galleryCategoryInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid category." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("gallery_categories")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      sort_order: parsed.data.sortOrder,
      is_visible: parsed.data.isVisible,
      is_archived: false,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Failed to create category." };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "gallery_category_created",
    entityType: "gallery_category",
    entityId: data.id,
  }).catch(() => {});
  revalidateGalleryPaths();
  return { ok: true, data: { id: data.id } };
}

export async function updateGalleryCategoryAction(
  categoryId: string,
  input: { name?: string; isVisible?: boolean; isArchived?: boolean; sortOrder?: number }
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can manage gallery categories." };
  }
  const supabase = await createSupabaseServerClient();
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.isVisible !== undefined) patch.is_visible = input.isVisible;
  if (input.isArchived !== undefined) patch.is_archived = input.isArchived;
  if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;

  const { error } = await supabase
    .from("gallery_categories")
    .update(patch)
    .eq("id", categoryId);
  if (error) return { ok: false, error: error.message };
  revalidateGalleryPaths();
  return { ok: true };
}

export async function addGalleryItemAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to edit the gallery." };
  }
  const parsed = galleryItemInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid item." };
  const d = parsed.data;
  if (!d.propertyId && sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Select an assigned property for this gallery item." };
  }
  if (
    d.propertyId &&
    !canAccessProperty(sr.session.profile.role, sr.session.assignedPropertyIds, d.propertyId)
  ) {
    return { ok: false, error: "Not authorized for this property." };
  }
  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("gallery_items")
    .insert({
      media_asset_id: d.mediaAssetId,
      property_id: d.propertyId,
      room_category_id: d.roomCategoryId,
      gallery_category_id: d.galleryCategoryId,
      caption: d.caption,
      is_featured: d.isFeatured,
      sort_order: d.sortOrder,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !created) return { ok: false, error: error?.message ?? "Failed to add gallery item." };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "gallery_item_added",
    entityType: "gallery_item",
    entityId: created.id,
    propertyId: d.propertyId,
  }).catch(() => {});
  revalidateGalleryPaths();
  return { ok: true, data: { id: created.id } };
}

export async function publishGalleryItemAction(
  itemId: string,
  publish: boolean
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canPublishContent(sr.session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }
  const supabase = await createSupabaseServerClient();
  const { data: item } = await supabase
    .from("gallery_items")
    .select("id, media_asset_id, property_id")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { ok: false, error: "Gallery item not found." };

  if (publish) {
    try {
      await promoteMediaAssetToPublic(supabase, sr.session, item.media_asset_id);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to publish image.",
      };
    }
  }

  const { error } = await supabase
    .from("gallery_items")
    .update({ status: publish ? "published" : "draft" })
    .eq("id", itemId);
  if (error) return { ok: false, error: error.message };
  revalidateGalleryPaths();
  return { ok: true };
}

export async function reorderGalleryItemsAction(
  orderedIds: string[]
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to reorder gallery." };
  }
  const supabase = await createSupabaseServerClient();
  await Promise.all(
    orderedIds.map((id, idx) =>
      supabase.from("gallery_items").update({ sort_order: idx }).eq("id", id)
    )
  );
  revalidateGalleryPaths();
  return { ok: true };
}

export async function removeGalleryItemAction(itemId: string): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to remove gallery items." };
  }
  const supabase = await createSupabaseServerClient();
  // Removing the gallery_items row NEVER deletes the underlying shared media_asset
  const { error } = await supabase.from("gallery_items").delete().eq("id", itemId);
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "gallery_item_removed",
    entityType: "gallery_item",
    entityId: itemId,
  }).catch(() => {});
  revalidateGalleryPaths();
  return { ok: true };
}
