"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";
import { experienceInputSchema } from "@/lib/admin/phase3b-validation";
import { uuidSchema } from "@/lib/admin/validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateExperiencePaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/experiences");
  revalidatePath("/experiences");
  revalidatePath("/");
  revalidatePath("/properties");
}

export async function createExperienceAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can create global experiences." };
  }
  const parsed = experienceInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid experience." };
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: created, error } = await supabase
    .from("experiences")
    .insert({
      title: d.title,
      slug: d.slug,
      category: d.category,
      short_description: d.shortDescription,
      description: d.description,
      location_label: d.locationLabel,
      distance_label: d.distanceLabel,
      travel_time_label: d.travelTimeLabel,
      transport_info: d.transportInfo,
      directions_url: d.directionsUrl,
      is_featured: d.isFeatured,
      sort_order: d.sortOrder,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !created) {
    if (error?.code === "23505") {
      return { ok: false, error: `Experience slug "${d.slug}" already exists.` };
    }
    return { ok: false, error: error?.message ?? "Failed to create experience." };
  }

  await supabase.from("content_drafts").insert({
    entity_type: "experience",
    entity_key: created.id,
    property_id: null,
    draft_payload: d,
    has_unpublished_changes: true,
    updated_by: sr.session.userId,
  });

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "experience_created",
    entityType: "experience",
    entityId: created.id,
    metadata: { slug: d.slug },
  }).catch(() => {});
  revalidateExperiencePaths();
  return { ok: true, data: { id: created.id } };
}

export async function saveExperienceDraftAction(
  experienceId: string,
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can edit global experiences." };
  }
  if (!uuidSchema.safeParse(experienceId).success) return { ok: false, error: "Invalid ID." };
  const parsed = experienceInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid experience." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("content_drafts").upsert(
    {
      entity_type: "experience",
      entity_key: experienceId,
      property_id: null,
      draft_payload: parsed.data,
      has_unpublished_changes: true,
      updated_by: sr.session.userId,
    },
    { onConflict: "entity_type,entity_key" }
  );
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "experience_draft_saved",
    entityType: "experience",
    entityId: experienceId,
  }).catch(() => {});
  revalidatePath(`/admin/experiences/${experienceId}`);
  revalidatePath("/admin/experiences");
  return { ok: true };
}

export async function publishExperienceAction(
  experienceId: string
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can publish global experiences." };
  }
  const supabase = await createSupabaseServerClient();

  const { data: draftRow } = await supabase
    .from("content_drafts")
    .select("draft_payload")
    .eq("entity_type", "experience")
    .eq("entity_key", experienceId)
    .maybeSingle();

  if (draftRow?.draft_payload) {
    const parsed = experienceInputSchema.safeParse(draftRow.draft_payload);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid draft." };
    }
    const d = parsed.data;
    if (d.mediaAssetId) {
      try {
        await promoteMediaAssetToPublic(supabase, sr.session, d.mediaAssetId);
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to publish experience image.",
        };
      }
    }

    const { error: upError } = await supabase
      .from("experiences")
      .update({
        title: d.title,
        slug: d.slug,
        category: d.category,
        short_description: d.shortDescription,
        description: d.description,
        location_label: d.locationLabel,
        distance_label: d.distanceLabel,
        travel_time_label: d.travelTimeLabel,
        transport_info: d.transportInfo,
        directions_url: d.directionsUrl,
        media_asset_id: d.mediaAssetId,
        is_featured: d.isFeatured,
        sort_order: d.sortOrder,
        status: "published",
      })
      .eq("id", experienceId);
    if (upError) return { ok: false, error: upError.message };

    await supabase.from("property_experiences").delete().eq("experience_id", experienceId);
    if (d.propertyLinks.length > 0) {
      await supabase.from("property_experiences").insert(
        d.propertyLinks.map((pl, idx) => ({
          property_id: pl.propertyId,
          experience_id: experienceId,
          distance_override: pl.distanceOverride,
          travel_time_override: pl.travelTimeOverride,
          sort_order: idx,
        }))
      );
    }

    await supabase.from("media_references").delete().eq("entity_type", "experience").eq("entity_id", experienceId);
    if (d.mediaAssetId) {
      await supabase.from("media_references").upsert(
        {
          media_asset_id: d.mediaAssetId,
          entity_type: "experience",
          entity_id: experienceId,
          field_name: "media_asset_id",
          is_published: true,
        },
        { onConflict: "media_asset_id,entity_type,entity_id,field_name" }
      );
    }

    await supabase
      .from("content_drafts")
      .update({ has_unpublished_changes: false })
      .eq("entity_type", "experience")
      .eq("entity_key", experienceId);
  } else {
    const { error } = await supabase
      .from("experiences")
      .update({ status: "published" })
      .eq("id", experienceId);
    if (error) return { ok: false, error: error.message };
  }

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "experience_published",
    entityType: "experience",
    entityId: experienceId,
  }).catch(() => {});
  revalidateExperiencePaths();
  revalidatePath(`/admin/experiences/${experienceId}`);
  return { ok: true };
}

export async function setExperienceStatusAction(
  experienceId: string,
  status: "draft" | "archived"
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can change experience status." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("experiences")
    .update({ status })
    .eq("id", experienceId);
  if (error) return { ok: false, error: error.message };
  await supabase
    .from("media_references")
    .update({ is_published: false })
    .eq("entity_type", "experience")
    .eq("entity_id", experienceId);
  await writeActivityLog({
    actorId: sr.session.userId,
    action: status === "archived" ? "experience_archived" : "experience_unpublished",
    entityType: "experience",
    entityId: experienceId,
  }).catch(() => {});
  revalidateExperiencePaths();
  return { ok: true };
}
