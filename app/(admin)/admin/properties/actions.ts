"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { notifyIndexNowPaths } from "@/lib/seo/indexnow";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  canAccessProperty,
  canCreateProperty,
  canDeleteProperty,
  canEditPropertyDraft,
  canPublishContent,
} from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import {
  createPropertySchema,
  propertyDraftSchema,
  uuidSchema,
  type PropertyDraftInput,
} from "@/lib/admin/validation";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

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

function revalidatePropertyPublicPaths(slug?: string | null) {
  invalidatePublishedContent();
  revalidatePath("/admin");
  revalidatePath("/admin/properties");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/rooms");
  revalidatePath("/gallery");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidatePath(`/properties/${slug}`);
    revalidatePath(`/properties/${slug}/rooms`);
  }
}

export async function createPropertyAction(
  input: PropertyDraftInput,
  options?: { publishImmediately?: boolean }
): Promise<ActionResult<{ id: string; slug: string; status: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canCreateProperty(session.profile.role)) {
    return { ok: false, error: "Only Super Admins can create new properties." };
  }

  const parsed = createPropertySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted validation errors.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }
  const draft = parsed.data;
  const supabase = await createSupabaseServerClient();

  // Check slug uniqueness
  const { data: existingSlug } = await supabase
    .from("properties")
    .select("id")
    .eq("slug", draft.slug)
    .maybeSingle();
  if (existingSlug) {
    return {
      ok: false,
      error: `A property with the URL slug "${draft.slug}" already exists.`,
      fieldErrors: { slug: "This URL slug is already taken." },
    };
  }

  const { data: created, error: insertError } = await supabase
    .from("properties")
    .insert({
      slug: draft.slug,
      name: draft.name,
      legal_name: draft.legalName,
      licence_number: draft.licenceNumber,
      property_classification: draft.propertyClassification,
      status: "draft",
      is_primary: false,
      timezone: draft.timezone,
      currency: draft.currency,
      default_locale: draft.defaultLocale,
      languages: draft.languages,
      short_description: draft.shortDescription,
      full_description: draft.fullDescription,
      address_line: draft.addressLine,
      island: draft.island,
      city: draft.city,
      region: draft.region,
      postal_code: draft.postalCode,
      country_code: draft.countryCode,
      latitude: draft.latitude,
      longitude: draft.longitude,
      google_maps_url: draft.googleMapsUrl,
      google_maps_embed_url: draft.googleMapsEmbedUrl,
      check_in_policy: draft.checkInPolicy,
      check_out_policy: draft.checkOutPolicy,
      booking_mode: "enquiry_only",
    })
    .select("id, slug")
    .single();

  if (insertError || !created) {
    return {
      ok: false,
      error: insertError?.message ?? "Failed to create property.",
    };
  }

  await supabase.from("property_drafts").insert({
    property_id: created.id,
    draft_payload: draft,
    has_unpublished_changes: true,
    revision_version: 1,
    updated_by: session.userId,
  });

  // Also seed contacts/amenities/policies into draft; only publish if requested
  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "property_created",
      entityType: "property",
      entityId: created.id,
      propertyId: created.id,
      metadata: { slug: created.slug, name: draft.name },
    });
  } catch {
    // non-blocking
  }

  if (options?.publishImmediately && canPublishContent(session.profile)) {
    const pub = await publishPropertyAction(created.id);
    if (pub.ok) {
      return {
        ok: true,
        data: { id: created.id, slug: created.slug, status: "published" },
      };
    }
    return {
      ok: true,
      error: `Draft saved, but publishing failed: ${pub.error}`,
      data: { id: created.id, slug: created.slug, status: "draft" },
    };
  }

  revalidatePropertyPublicPaths(created.slug);
  return {
    ok: true,
    data: { id: created.id, slug: created.slug, status: "draft" },
  };
}

export async function savePropertyDraftAction(
  propertyId: string,
  input: PropertyDraftInput,
  expectedRevisionVersion?: number
): Promise<ActionResult<{ revisionVersion: number }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!uuidSchema.safeParse(propertyId).success) {
    return { ok: false, error: "Invalid property identifier." };
  }

  if (
    !canEditPropertyDraft(session.profile.role) ||
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      propertyId,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "You do not have permission to edit this property." };
  }

  const parsed = propertyDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted validation errors.",
      fieldErrors: collectFieldErrors(parsed.error.issues),
    };
  }
  const draft = parsed.data;
  const supabase = await createSupabaseServerClient();

  // Check duplicate slug against other properties
  const { data: slugConflict } = await supabase
    .from("properties")
    .select("id")
    .eq("slug", draft.slug)
    .neq("id", propertyId)
    .maybeSingle();

  if (slugConflict) {
    return {
      ok: false,
      error: `Another property already uses slug "${draft.slug}".`,
      fieldErrors: { slug: "This URL slug is already in use." },
    };
  }

  // Optimistic concurrency check
  const { data: currentDraft } = await supabase
    .from("property_drafts")
    .select("revision_version")
    .eq("property_id", propertyId)
    .maybeSingle();

  if (
    currentDraft &&
    typeof expectedRevisionVersion === "number" &&
    currentDraft.revision_version !== expectedRevisionVersion
  ) {
    return {
      ok: false,
      error:
        "Another administrator saved newer changes to this draft. Reload the page to review the latest version before saving.",
    };
  }

  const nextRevision = (currentDraft?.revision_version ?? 0) + 1;

  const { error: upsertError } = await supabase
    .from("property_drafts")
    .upsert(
      {
        property_id: propertyId,
        draft_payload: draft,
        has_unpublished_changes: true,
        revision_version: nextRevision,
        updated_by: session.userId,
      },
      { onConflict: "property_id" }
    );

  if (upsertError) {
    return { ok: false, error: upsertError.message };
  }

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "property_draft_saved",
      entityType: "property",
      entityId: propertyId,
      propertyId,
      metadata: { revision_version: nextRevision, slug: draft.slug },
    });
  } catch {
    // non-blocking
  }

  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath(`/admin/properties/${propertyId}/preview`);
  revalidatePath("/admin/properties");

  return { ok: true, data: { revisionVersion: nextRevision } };
}

export async function publishPropertyAction(
  propertyId: string
): Promise<ActionResult<{ slug: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!uuidSchema.safeParse(propertyId).success) {
    return { ok: false, error: "Invalid property identifier." };
  }
  if (!canPublishContent(session.profile)) {
    return {
      ok: false,
      error: "Your account does not have publishing permission.",
    };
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

  const { data: propRow } = await supabase
    .from("properties")
    .select("slug, hero_media_id, og_media_id")
    .eq("id", propertyId)
    .maybeSingle();

  if (!propRow) {
    return { ok: false, error: "Property not found." };
  }

  // Promote any private_draft media assets referenced in the draft before transactional RPC
  const { data: draftRow } = await supabase
    .from("property_drafts")
    .select("draft_payload")
    .eq("property_id", propertyId)
    .maybeSingle();

  const payload = (draftRow?.draft_payload ?? {}) as Partial<PropertyDraftInput>;
  const mediaIdsToPromote = new Set<string>();
  const addIfUuid = (val: string | null | undefined) => {
    if (val && uuidSchema.safeParse(val).success) mediaIdsToPromote.add(val);
  };

  addIfUuid(payload.heroMediaId ?? propRow.hero_media_id);
  addIfUuid(payload.ogMediaId ?? propRow.og_media_id);
  addIfUuid(payload.seo?.ogMediaId);
  for (const g of payload.gallery ?? []) {
    addIfUuid(g.mediaAssetId);
  }

  const mediaIdsList = Array.from(mediaIdsToPromote);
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
            ? `Failed to publish media asset: ${failure.reason.message}`
            : "Failed to publish a referenced media asset.",
      };
    }
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "publish_property",
    { p_property_id: propertyId }
  );

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const newSlug =
    (rpcData as { slug?: string } | null)?.slug ?? propRow.slug;

  revalidatePropertyPublicPaths(propRow.slug);
  if (newSlug !== propRow.slug) {
    revalidatePropertyPublicPaths(newSlug);
  }
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath(`/admin/properties/${propertyId}/preview`);
  void notifyIndexNowPaths(
    [
      "/",
      "/properties",
      "/rooms",
      `/properties/${propRow.slug}`,
      `/properties/${propRow.slug}/rooms`,
      `/properties/${newSlug}`,
      `/properties/${newSlug}/rooms`,
    ],
    "property_publish"
  );

  return { ok: true, data: { slug: newSlug } };
}

export async function setPropertyLifecycleAction(
  propertyId: string,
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
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "set_property_lifecycle_status",
    {
      p_property_id: propertyId,
      p_target_status: targetStatus,
    }
  );

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const slug = (rpcData as { slug?: string } | null)?.slug;
  revalidatePropertyPublicPaths(slug);
  revalidatePath(`/admin/properties/${propertyId}`);
  void notifyIndexNowPaths(
    slug
      ? ["/", "/properties", "/rooms", `/properties/${slug}`, `/properties/${slug}/rooms`]
      : ["/properties", "/rooms"],
    `property_lifecycle_${targetStatus}`
  );
  return { ok: true };
}

export async function deletePropertyAction(
  propertyId: string
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canDeleteProperty(session.profile.role)) {
    return { ok: false, error: "Only Super Admins can permanently delete properties." };
  }

  const supabase = await createSupabaseServerClient();

  const [roomsRes, unitsRes, resRes] = await Promise.all([
    supabase
      .from("room_categories")
      .select("id", { count: "exact", head: true })
      .eq("property_id", propertyId),
    supabase
      .from("bookable_units")
      .select("id", { count: "exact", head: true })
      .eq("property_id", propertyId),
    supabase
      .from("reservations")
      .select("id", { count: "exact", head: true })
      .eq("property_id", propertyId),
  ]);

  if ((resRes.count ?? 0) > 0) {
    return {
      ok: false,
      error: "Cannot delete a property with historical reservations. Archive it instead.",
    };
  }
  if ((unitsRes.count ?? 0) > 0 || (roomsRes.count ?? 0) > 0) {
    return {
      ok: false,
      error:
        "Remove or archive associated rooms and bookable units before permanently deleting this property, or archive the property instead.",
    };
  }

  const { data: propRow } = await supabase
    .from("properties")
    .select("slug, status, is_primary")
    .eq("id", propertyId)
    .maybeSingle();

  if (!propRow) return { ok: false, error: "Property not found." };
  if (propRow.is_primary) {
    return {
      ok: false,
      error: "Cannot delete the primary property. Assign another primary property first.",
    };
  }
  if (propRow.status === "published") {
    return {
      ok: false,
      error: "Unpublish or archive this property before deleting it permanently.",
    };
  }

  const { error: deleteError } = await supabase
    .from("properties")
    .delete()
    .eq("id", propertyId);

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "property_deleted",
      entityType: "property",
      entityId: propertyId,
      propertyId: null,
      metadata: { slug: propRow.slug },
    });
  } catch {
    // non-blocking
  }

  revalidatePropertyPublicPaths(propRow.slug);
  void notifyIndexNowPaths(
    ["/properties", `/properties/${propRow.slug}`, `/properties/${propRow.slug}/rooms`],
    "property_delete"
  );
  return { ok: true };
}
