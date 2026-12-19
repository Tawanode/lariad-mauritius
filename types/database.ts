/**
 * Phase 1 baseline Database schema type definitions matching `supabase/migrations/`.
 *
 * Once the new Supabase project (`lescale-vanille-tahiti`) is provisioned and
 * migrations are applied, regenerate exact types with:
 *   supabase gen types typescript --project-id <NEW_PROJECT_REF> > types/database.ts
 */

export type PublicationStatus = "draft" | "published" | "archived";
export type BookingMode = "smoobu_embed" | "smoobu_link" | "enquiry_only";
export type ReservationStatus = "confirmed" | "modified" | "cancelled" | "blocked";
export type MediaVisibility = "private_draft" | "public_published" | "admin_export";
export type LocaleCode = "en" | "fr";

export interface JsonObject {
  [key: string]: unknown;
}
