"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { canAccessProperty } from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { enquiryUpdateSchema } from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

export async function updateEnquiryAction(
  enquiryId: string,
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };

  const role = sr.session.profile.role;
  if (role !== "super_admin" && role !== "property_manager") {
    return {
      ok: false,
      error: "Only Super Admins and Property Managers can update enquiry status or notes.",
    };
  }

  const parsed = enquiryUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid update." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("enquiries")
    .select("id, property_id")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!existing) return { ok: false, error: "Enquiry not found." };
  if (
    role !== "super_admin" &&
    (!existing.property_id ||
      !canAccessProperty(role, sr.session.assignedPropertyIds, existing.property_id))
  ) {
    return { ok: false, error: "Not authorized for this enquiry." };
  }

  const { error } = await supabase
    .from("enquiries")
    .update({
      status: parsed.data.status,
      internal_notes: parsed.data.internalNotes,
    })
    .eq("id", enquiryId);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "enquiry_updated",
    entityType: "enquiry",
    entityId: enquiryId,
    propertyId: existing.property_id,
    metadata: { status: parsed.data.status },
  }).catch(() => {});

  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${enquiryId}`);
  return { ok: true };
}
