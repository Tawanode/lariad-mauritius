import "server-only";

import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { PublicLocale } from "@/lib/i18n/config";

export type PublishedTranslationsMap = Map<string, Record<string, string>>;

/**
 * Loads ONLY published translations from `public.published_content_translations`
 * (NEVER reads private draft rows from `public.content_translations`).
 *
 * Returns an empty map immediately for English (`locale === "en"`).
 */
export const getPublishedTranslationsMap = cache(
  async function getPublishedTranslationsMap(
    locale: PublicLocale
  ): Promise<PublishedTranslationsMap> {
    const map: PublishedTranslationsMap = new Map();
    if (locale !== "fr" || !isSupabaseConfigured()) {
      return map;
    }

    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("published_content_translations")
      .select("entity_type,entity_id,field_name,published_value")
      .eq("locale", locale);

    if (error || !data) return map;

    for (const row of data as Array<Record<string, unknown>>) {
      const entityType = String(row.entity_type ?? "");
      const entityId = String(row.entity_id ?? "");
      const fieldName = String(row.field_name ?? "");
      const value = String(row.published_value ?? "").trim();
      if (!entityType || !entityId || !fieldName || !value) continue;
      const key = `${entityType}:${entityId}`;
      const existing = map.get(key) ?? {};
      existing[fieldName] = value;
      map.set(key, existing);
    }

    return map;
  }
);

export function pickPublishedTranslation(
  map: PublishedTranslationsMap,
  entityType: string,
  entityId: string | null | undefined,
  fieldName: string,
  fallback: string
): string {
  if (!entityId) return fallback;
  const entry = map.get(`${entityType}:${entityId}`);
  const translated = entry?.[fieldName];
  return translated && translated.trim().length > 0 ? translated : fallback;
}
