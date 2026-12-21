"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";
import { siteSettingsInputSchema } from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

export async function saveSettingsDraftAction(
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can update global settings." };
  }
  const parsed = siteSettingsInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("content_drafts").upsert(
    {
      entity_type: "site_settings",
      entity_key: "global",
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
    action: "settings_draft_saved",
    entityType: "site_settings",
  }).catch(() => {});
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function publishSettingsAction(
  input: unknown
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can publish global settings." };
  }
  const parsed = siteSettingsInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();

  const mediaToPromote = [
    d.logoMediaId,
    d.footerLogoMediaId,
    d.faviconMediaId,
    d.defaultOgMediaId,
  ].filter(Boolean) as string[];

  const uniqueMedia = Array.from(new Set(mediaToPromote));
  const promoteResults = await Promise.allSettled(
    uniqueMedia.map((id) => promoteMediaAssetToPublic(supabase, sr.session, id))
  );
  const failedPromote = promoteResults.find((r) => r.status === "rejected");
  if (failedPromote && failedPromote.status === "rejected") {
    return {
      ok: false,
      error:
        failedPromote.reason instanceof Error
          ? failedPromote.reason.message
          : "Failed to publish branding media.",
    };
  }

  const { error: brandErr } = await supabase.from("site_settings").upsert(
    {
      setting_key: "public_brand",
      is_public: true,
      updated_by: sr.session.userId,
      value: {
        brandName: d.brandName,
        siteName: d.siteName,
        propertyType: d.propertyType ?? "",
        languagesLabel: d.languagesLabel ?? "English and French",
        tagline: d.tagline ?? "",
      },
    },
    { onConflict: "setting_key" }
  );
  if (brandErr) return { ok: false, error: brandErr.message };

  const { error: globalErr } = await supabase.from("site_settings").upsert(
    {
      setting_key: "global_config",
      is_public: false,
      updated_by: sr.session.userId,
      value: {
        logoMediaId: d.logoMediaId,
        footerLogoMediaId: d.footerLogoMediaId,
        faviconMediaId: d.faviconMediaId,
        defaultOgMediaId: d.defaultOgMediaId,
        globalPhone: d.globalPhone,
        globalWhatsApp: d.globalWhatsApp,
        globalEmail: d.globalEmail,
        primaryAddress: d.primaryAddress,
        defaultLocale: d.defaultLocale,
        defaultTimezone: d.defaultTimezone,
        defaultCurrency: d.defaultCurrency,
        dateFormat: d.dateFormat,
        defaultSeoTitle: d.defaultSeoTitle,
        defaultSeoDescription: d.defaultSeoDescription,
        defaultCtaLabel: d.defaultCtaLabel,
        privacyPolicySummary: d.privacyPolicySummary,
      },
    },
    { onConflict: "setting_key" }
  );
  if (globalErr) return { ok: false, error: globalErr.message };

  await supabase
    .from("content_drafts")
    .update({ has_unpublished_changes: false, updated_by: sr.session.userId })
    .eq("entity_type", "site_settings")
    .eq("entity_key", "global");

  await writeActivityLog({
    actorId: sr.session.userId,
    action: "settings_published",
    entityType: "site_settings",
  }).catch(() => {});

  invalidatePublishedContent();
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { ok: true };
}
