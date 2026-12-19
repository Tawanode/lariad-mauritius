/**
 * Repository layer boundary (Phase 2+).
 *
 * All Supabase PostgreSQL reads/writes for properties, rooms, bookable units,
 * CMS pages, media assets, enquiries, and reservations will live here.
 *
 * During Phase 0–1, the public website continues reading from the verified
 * static data modules under `@/data/*`.
 */
export const REPOSITORY_LAYER_STATUS = "phase_1_foundation_ready" as const;
