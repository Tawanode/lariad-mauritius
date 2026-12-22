"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { notifyIndexNowPaths } from "@/lib/seo/indexnow";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  canAccessProperty,
  canEditPropertyDraft,
  canPublishContent,
} from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import {
  roomDraftSchema,
  uuidSchema,
  type RoomDraftInput,
} from "@/lib/admin/validation";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function collectFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

function revalidateRoomPaths(propertySlug?: string | null, roomSlug?: string | null) {
  invalidatePublishedContent();
  revalidatePath("/admin");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/properties");
  revalidatePath("/");
  revalidatePath("/rooms");
  revalidatePath("/properties");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");
  if (propertySlug) {
    revalidatePath(`/properties/${propertySlug}`);
    revalidatePath(`/properties/${propertySlug}/rooms`);
    if (roomSlug) {
      revalidatePath(`/properties/${propertySlug}/rooms/${roomSlug}`);
    }
  }
}

export async function createRoomCategoryAction(
  input: RoomDraftInput
): Promise<ActionResult<{ id: string; slug: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (
    session.profile.role !== "super_admin" &&
    session.profile.role !== "property_manager"
  ) {
    return {
      ok: false,
      error: "Only Super Admins and Property Managers can create accommodations.",
    };
  }

  const parsed = roomDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted validation errors.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }
  const draft = parsed.data;

  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      draft.propertyId,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "You do not have access to this property." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: existingSlug } = await supabase
    .from("room_categories")
    .select("id")
    .eq("property_id", draft.propertyId)
    .eq("slug", draft.slug)
    .maybeSingle();

  if (existingSlug) {
    return {
      ok: false,
      error: `Another accommodation in this property already uses slug "${draft.slug}".`,
      fieldErrors: { slug: "Slug already used in this property." },
    };
  }

  const { data: created, error: insertError } = await supabase
    .from("room_categories")
    .insert({
      property_id: draft.propertyId,
      slug: draft.slug,
      name: draft.name,
      category_label: draft.categoryLabel,
      status: "draft",
      max_guests: draft.maxGuests,
      max_adults: draft.maxAdults,
      max_children: draft.maxChildren,
      bedroom_count: draft.bedroomCount,
      bathroom_count: draft.bathroomCount,
      bed_configuration: draft.bedConfiguration,
      size_sqm: draft.sizeSqm,
      short_description: draft.shortDescription,
      full_description: draft.fullDescription,
      sort_order: draft.sortOrder,
    })
    .select("id, slug")
    .single();

  if (insertError || !created) {
    return {
      ok: false,
      error: insertError?.message ?? "Failed to create accommodation.",
    };
  }

  await supabase.from("room_category_drafts").insert({
    room_category_id: created.id,
    property_id: draft.propertyId,
    draft_payload: draft,
    has_unpublished_changes: true,
    revision_version: 1,
    updated_by: session.userId,
  });

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "room_created",
      entityType: "room_category",
      entityId: created.id,
      propertyId: draft.propertyId,
      metadata: { slug: created.slug, name: draft.name },
    });
  } catch {
    // non-blocking
  }

  revalidateRoomPaths();
  return { ok: true, data: { id: created.id, slug: created.slug } };
}

export async function saveRoomDraftAction(
  roomCategoryId: string,
  input: RoomDraftInput,
  expectedRevisionVersion?: number
): Promise<ActionResult<{ revisionVersion: number }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!uuidSchema.safeParse(roomCategoryId).success) {
    return { ok: false, error: "Invalid accommodation identifier." };
  }

  const parsed = roomDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted validation errors.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }
  const draft = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: roomRow } = await supabase
    .from("room_categories")
    .select("id, property_id")
    .eq("id", roomCategoryId)
    .maybeSingle();

  if (!roomRow) {
    return { ok: false, error: "Accommodation not found." };
  }

  if (
    !canEditPropertyDraft(session.profile.role) ||
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      roomRow.property_id,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized to edit this accommodation." };
  }

  // Prevent reassigning across properties through form tampering
  const safeDraft: RoomDraftInput = {
    ...draft,
    propertyId: roomRow.property_id,
  };

  const { data: slugConflict } = await supabase
    .from("room_categories")
    .select("id")
    .eq("property_id", roomRow.property_id)
    .eq("slug", safeDraft.slug)
    .neq("id", roomCategoryId)
    .maybeSingle();

  if (slugConflict) {
    return {
      ok: false,
      error: `Another accommodation in this property already uses slug "${safeDraft.slug}".`,
      fieldErrors: { slug: "This slug is already in use." },
    };
  }

  const { data: currentDraft } = await supabase
    .from("room_category_drafts")
    .select("revision_version")
    .eq("room_category_id", roomCategoryId)
    .maybeSingle();

  if (
    currentDraft &&
    typeof expectedRevisionVersion === "number" &&
    currentDraft.revision_version !== expectedRevisionVersion
  ) {
    return {
      ok: false,
      error:
        "Another administrator saved newer changes to this accommodation. Reload the page before saving.",
    };
  }

  const nextRevision = (currentDraft?.revision_version ?? 0) + 1;

  const { error: upsertError } = await supabase
    .from("room_category_drafts")
    .upsert(
      {
        room_category_id: roomCategoryId,
        property_id: roomRow.property_id,
        draft_payload: safeDraft,
        has_unpublished_changes: true,
        revision_version: nextRevision,
        updated_by: session.userId,
      },
      { onConflict: "room_category_id" }
    );

  if (upsertError) {
    return { ok: false, error: upsertError.message };
  }

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "room_draft_saved",
      entityType: "room_category",
      entityId: roomCategoryId,
      propertyId: roomRow.property_id,
      metadata: { revision_version: nextRevision, slug: safeDraft.slug },
    });
  } catch {
    // non-blocking
  }

  revalidatePath(`/admin/rooms/${roomCategoryId}`);
  revalidatePath(`/admin/rooms/${roomCategoryId}/preview`);
  revalidatePath("/admin/rooms");
  return { ok: true, data: { revisionVersion: nextRevision } };
}

export async function publishRoomAction(
  roomCategoryId: string
): Promise<ActionResult<{ slug: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canPublishContent(session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: roomRow } = await supabase
    .from("room_categories")
    .select("id, property_id, slug, hero_media_id")
    .eq("id", roomCategoryId)
    .maybeSingle();

  if (!roomRow) {
    return { ok: false, error: "Accommodation not found." };
  }
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      roomRow.property_id,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this property." };
  }

  const { data: propRow } = await supabase
    .from("properties")
    .select("slug")
    .eq("id", roomRow.property_id)
    .maybeSingle();

  const { data: draftRow } = await supabase
    .from("room_category_drafts")
    .select("draft_payload")
    .eq("room_category_id", roomCategoryId)
    .maybeSingle();

  const payload = (draftRow?.draft_payload ?? {}) as Partial<RoomDraftInput>;
  const mediaIds = new Set<string>();
  const addId = (val: string | null | undefined) => {
    if (val && uuidSchema.safeParse(val).success) mediaIds.add(val);
  };
  addId(payload.heroMediaId ?? roomRow.hero_media_id);
  addId(payload.seo?.ogMediaId);
  for (const g of payload.gallery ?? []) addId(g.mediaAssetId);

  const mediaIdsList = Array.from(mediaIds);
  for (let i = 0; i < mediaIdsList.length; i += 10) {
    const batch = mediaIdsList.slice(i, i + 10);
    const results = await Promise.allSettled(
      batch.map((mediaId) =>
        promoteMediaAssetToPublic(supabase, session, mediaId)
      )
    );
    const failure = results.find((r) => r.status === "rejected");
    if (failure && failure.status === "rejected") {
      return {
        ok: false,
        error:
          failure.reason instanceof Error
            ? `Failed to publish room media: ${failure.reason.message}`
            : "Failed to publish room media.",
      };
    }
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "publish_room_category",
    { p_room_category_id: roomCategoryId }
  );

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const newSlug =
    (rpcData as { slug?: string } | null)?.slug ?? roomRow.slug;
  revalidateRoomPaths(propRow?.slug, roomRow.slug);
  if (newSlug !== roomRow.slug) revalidateRoomPaths(propRow?.slug, newSlug);
  revalidatePath(`/admin/rooms/${roomCategoryId}`);
  void notifyIndexNowPaths(
    [
      "/rooms",
      ...(propRow?.slug
        ? [
            `/properties/${propRow.slug}`,
            `/properties/${propRow.slug}/rooms`,
            `/properties/${propRow.slug}/rooms/${roomRow.slug}`,
            `/properties/${propRow.slug}/rooms/${newSlug}`,
          ]
        : []),
    ],
    "room_publish"
  );
  return { ok: true, data: { slug: newSlug } };
}

export async function setRoomLifecycleAction(
  roomCategoryId: string,
  targetStatus: "draft" | "archived"
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canPublishContent(session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "set_room_lifecycle_status",
    {
      p_room_category_id: roomCategoryId,
      p_target_status: targetStatus,
    }
  );

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const propertyId = (rpcData as { propertyId?: string } | null)?.propertyId;
  const slug = (rpcData as { slug?: string } | null)?.slug;
  if (propertyId) {
    const { data: prop } = await supabase
      .from("properties")
      .select("slug")
      .eq("id", propertyId)
      .maybeSingle();
    revalidateRoomPaths(prop?.slug, slug);
    void notifyIndexNowPaths(
      [
        "/rooms",
        ...(prop?.slug
          ? [
              `/properties/${prop.slug}/rooms`,
              ...(slug ? [`/properties/${prop.slug}/rooms/${slug}`] : []),
            ]
          : []),
      ],
      `room_lifecycle_${targetStatus}`
    );
  } else {
    revalidateRoomPaths();
    void notifyIndexNowPaths(["/rooms"], `room_lifecycle_${targetStatus}`);
  }
  revalidatePath(`/admin/rooms/${roomCategoryId}`);
  return { ok: true };
}

export async function reorderRoomsAction(
  propertyId: string,
  orderedRoomIds: string[]
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (
    session.profile.role !== "super_admin" &&
    session.profile.role !== "property_manager"
  ) {
    return { ok: false, error: "Not authorized to reorder accommodations." };
  }
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      propertyId,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this property." };
  }

  const supabase = await createSupabaseServerClient();
  await Promise.all(
    orderedRoomIds.map((id, idx) =>
      supabase
        .from("room_categories")
        .update({ sort_order: idx })
        .eq("id", id)
        .eq("property_id", propertyId)
    )
  );

  revalidateRoomPaths();
  revalidatePath(`/admin/properties/${propertyId}`);
  return { ok: true };
}
