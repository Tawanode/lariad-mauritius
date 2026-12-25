"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { containsUnsafeMarkup, uuidSchema } from "@/lib/cms/registry";

export const BILINGUAL_ENTITY_TYPES = [
  "property",
  "room_category",
  "property_policy",
  "navigation_item",
  "cms_section",
  "faq",
  "experience",
  "seo_metadata",
  "amenity",
  "site_setting",
] as const;

export type BilingualEntityType = (typeof BILINGUAL_ENTITY_TYPES)[number];

const translationEntrySchema = z.object({
  fieldName: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/i, "Invalid field name."),
  value: z
    .string()
    .trim()
    .max(4000)
    .refine((v) => !containsUnsafeMarkup(v), "Raw HTML/scripts are not allowed."),
  translationLocked: z.boolean().optional(),
});

const saveTranslationsInputSchema = z.object({
  entityType: z.enum(BILINGUAL_ENTITY_TYPES),
  entityId: uuidSchema,
  locale: z.enum(["en", "fr"]),
  entries: z.array(translationEntrySchema).min(1).max(32),
  publishNow: z.boolean().optional(),
});

/**
 * Saves persistent localized draft fields to `public.content_translations`
 * (and optionally publishes them to `public.published_content_translations`)
 * for database-backed entities: properties, rooms, FAQs, amenities,
 * experiences, navigation items, footer/site settings, and SEO metadata.
 */
export async function saveEntityTranslationsAction(
  input: z.infer<typeof saveTranslationsInputSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireAdminSession({ module: "pages" });
  const parsed = saveTranslationsInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid translation payload.",
    };
  }

  const { entityType, entityId, locale, entries, publishNow } = parsed.data;
  if (publishNow && !canPublishContent(session.profile)) {
    return { ok: false, error: "You do not have permission to publish translations." };
  }

  const supabase = await createSupabaseServerClient();

  const draftRows = entries.map((e) => ({
    entity_type: entityType,
    entity_id: entityId,
    locale,
    field_name: e.fieldName,
    draft_value: e.value,
    ...(typeof e.translationLocked === "boolean"
      ? { translation_locked: e.translationLocked }
      : {}),
    updated_by: session.userId,
  }));

  const { error: draftErr } = await supabase
    .from("content_translations")
    .upsert(draftRows, {
      onConflict: "entity_type,entity_id,locale,field_name",
    });

  if (draftErr) {
    return { ok: false, error: draftErr.message };
  }

  if (publishNow) {
    const pubRows = entries.map((e) => ({
      entity_type: entityType,
      entity_id: entityId,
      locale,
      field_name: e.fieldName,
      published_value: e.value,
      published_at: new Date().toISOString(),
    }));

    const { error: pubErr } = await supabase
      .from("published_content_translations")
      .upsert(pubRows, {
        onConflict: "entity_type,entity_id,locale,field_name",
      });

    if (pubErr) {
      return { ok: false, error: pubErr.message };
    }

    invalidatePublishedContent();
    revalidatePath("/");
    revalidatePath("/fr");
  }

  return { ok: true };
}

export async function loadEntityTranslationsAction(input: {
  entityType: BilingualEntityType;
  entityId: string;
  locale: "en" | "fr";
}): Promise<
  | {
      ok: true;
      drafts: Record<string, string>;
      published: Record<string, string>;
      locked: Record<string, boolean>;
    }
  | { ok: false; error: string }
> {
  await requireAdminSession({ module: "pages" });
  const idCheck = uuidSchema.safeParse(input.entityId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid entity identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const [draftRes, pubRes] = await Promise.all([
    supabase
      .from("content_translations")
      .select("field_name,draft_value,translation_locked")
      .eq("entity_type", input.entityType)
      .eq("entity_id", idCheck.data)
      .eq("locale", input.locale),
    supabase
      .from("published_content_translations")
      .select("field_name,published_value")
      .eq("entity_type", input.entityType)
      .eq("entity_id", idCheck.data)
      .eq("locale", input.locale),
  ]);

  if (draftRes.error) {
    // Fallback if `translation_locked` column has not been migrated yet
    const fallbackDrafts = await supabase
      .from("content_translations")
      .select("field_name,draft_value")
      .eq("entity_type", input.entityType)
      .eq("entity_id", idCheck.data)
      .eq("locale", input.locale);

    const drafts: Record<string, string> = {};
    const published: Record<string, string> = {};
    const locked: Record<string, boolean> = {};
    for (const row of (fallbackDrafts.data ?? []) as Array<Record<string, unknown>>) {
      drafts[String(row.field_name)] = String(row.draft_value ?? "");
    }
    for (const row of (pubRes.data ?? []) as Array<Record<string, unknown>>) {
      published[String(row.field_name)] = String(row.published_value ?? "");
    }
    return { ok: true, drafts, published, locked };
  }

  const drafts: Record<string, string> = {};
  const published: Record<string, string> = {};
  const locked: Record<string, boolean> = {};
  for (const row of (draftRes.data ?? []) as Array<Record<string, unknown>>) {
    const k = String(row.field_name);
    drafts[k] = String(row.draft_value ?? "");
    locked[k] = Boolean(row.translation_locked);
  }
  for (const row of (pubRes.data ?? []) as Array<Record<string, unknown>>) {
    published[String(row.field_name)] = String(row.published_value ?? "");
  }

  return { ok: true, drafts, published, locked };
}
