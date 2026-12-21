"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { canAccessProperty, canManageUnits } from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import {
  bookableUnitSchema,
  uuidSchema,
  type BookableUnitInput,
} from "@/lib/admin/validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

export async function createBookableUnitAction(
  input: BookableUnitInput
): Promise<ActionResult<{ id: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canManageUnits(session.profile.role)) {
    return { ok: false, error: "Your role cannot create bookable units." };
  }

  const parsed = bookableUnitSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid unit details.",
    };
  }
  const data = parsed.data;

  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      data.propertyId,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this property." };
  }

  const supabase = await createSupabaseServerClient();

  // Explicit check that room category belongs to the same property
  const { data: roomRow } = await supabase
    .from("room_categories")
    .select("id, property_id")
    .eq("id", data.roomCategoryId)
    .maybeSingle();

  if (!roomRow || roomRow.property_id !== data.propertyId) {
    return {
      ok: false,
      error:
        "The selected accommodation category does not belong to the chosen property.",
    };
  }

  const { data: created, error: insertError } = await supabase
    .from("bookable_units")
    .insert({
      property_id: data.propertyId,
      room_category_id: data.roomCategoryId,
      unit_code: data.unitCode.toUpperCase(),
      unit_name: data.unitName,
      internal_notes: data.internalNotes,
      is_active: data.isActive,
      archived_at: data.isActive ? null : new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insertError || !created) {
    if (insertError?.code === "23505") {
      return {
        ok: false,
        error: `Unit code "${data.unitCode.toUpperCase()}" already exists in this property.`,
      };
    }
    return {
      ok: false,
      error: insertError?.message ?? "Failed to create bookable unit.",
    };
  }

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "unit_created",
      entityType: "bookable_unit",
      entityId: created.id,
      propertyId: data.propertyId,
      metadata: { unit_code: data.unitCode.toUpperCase() },
    });
  } catch {
    // non-blocking
  }

  revalidatePath("/admin");
  invalidatePublishedContent();
  revalidatePath("/admin/units");
  revalidatePath(`/admin/rooms/${data.roomCategoryId}`);
  revalidatePath(`/admin/properties/${data.propertyId}`);
  return { ok: true, data: { id: created.id } };
}

export async function updateBookableUnitAction(
  unitId: string,
  input: BookableUnitInput
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canManageUnits(session.profile.role)) {
    return { ok: false, error: "Your role cannot modify bookable units." };
  }
  if (!uuidSchema.safeParse(unitId).success) {
    return { ok: false, error: "Invalid unit identifier." };
  }

  const parsed = bookableUnitSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid unit details.",
    };
  }
  const data = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("bookable_units")
    .select("id, property_id, room_category_id")
    .eq("id", unitId)
    .maybeSingle();

  if (!existing) return { ok: false, error: "Unit not found." };
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      existing.property_id,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this unit." };
  }

  // Verify target room category belongs to the SAME property
  const { data: roomRow } = await supabase
    .from("room_categories")
    .select("id, property_id")
    .eq("id", data.roomCategoryId)
    .maybeSingle();

  if (!roomRow || roomRow.property_id !== existing.property_id) {
    return {
      ok: false,
      error: "Cannot assign a unit to an accommodation from another property.",
    };
  }

  const { error: updateError } = await supabase
    .from("bookable_units")
    .update({
      room_category_id: data.roomCategoryId,
      unit_code: data.unitCode.toUpperCase(),
      unit_name: data.unitName,
      internal_notes: data.internalNotes,
      is_active: data.isActive,
      archived_at: data.isActive ? null : new Date().toISOString(),
    })
    .eq("id", unitId);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: data.isActive ? "unit_updated" : "unit_deactivated",
      entityType: "bookable_unit",
      entityId: unitId,
      propertyId: existing.property_id,
      metadata: { unit_code: data.unitCode.toUpperCase(), is_active: data.isActive },
    });
  } catch {
    // non-blocking
  }

  revalidatePath("/admin");
  invalidatePublishedContent();
  revalidatePath("/admin/units");
  revalidatePath(`/admin/units/${unitId}`);
  revalidatePath(`/admin/rooms/${data.roomCategoryId}`);
  return { ok: true };
}

export async function toggleBookableUnitActiveAction(
  unitId: string,
  nextActive: boolean
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canManageUnits(session.profile.role)) {
    return { ok: false, error: "Your role cannot modify bookable units." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("bookable_units")
    .select("id, property_id, room_category_id, unit_code")
    .eq("id", unitId)
    .maybeSingle();

  if (!existing) return { ok: false, error: "Unit not found." };
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      existing.property_id,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this unit." };
  }

  const { error } = await supabase
    .from("bookable_units")
    .update({
      is_active: nextActive,
      archived_at: nextActive ? null : new Date().toISOString(),
    })
    .eq("id", unitId);

  if (error) return { ok: false, error: error.message };

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: nextActive ? "unit_reactivated" : "unit_deactivated",
      entityType: "bookable_unit",
      entityId: unitId,
      propertyId: existing.property_id,
      metadata: { unit_code: existing.unit_code },
    });
  } catch {
    // non-blocking
  }

  revalidatePath("/admin");
  invalidatePublishedContent();
  revalidatePath("/admin/units");
  revalidatePath(`/admin/rooms/${existing.room_category_id}`);
  return { ok: true };
}
