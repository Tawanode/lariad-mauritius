-- Phase 6B.3 Corrective Migration 0021
-- Neutralize remaining legacy Studio / One-Bedroom alt text & captions on media_assets
-- and sync seo_metadata draft_title/draft_description fields with published Vanira Iti / Vanira Nui copy.

BEGIN;

UPDATE public.media_assets
SET
  alt_text = 'Air-conditioned apartment bedroom at L''Escale Vanille in Fa''a''ā, Tahiti',
  caption = 'Apartment — Bedroom',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000102';

UPDATE public.media_assets
SET
  alt_text = 'Sleeping area inside a self-catering apartment at L''Escale Vanille in Fa''a''ā, Tahiti',
  caption = 'Apartment — Sleeping Area',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000103';

UPDATE public.seo_metadata
SET
  draft_title = published_title,
  draft_description = published_description,
  draft_og_title = published_og_title,
  draft_og_description = published_og_description,
  updated_at = now()
WHERE id IN (
  'a0000000-0000-4000-8000-000000001502',
  'a0000000-0000-4000-8000-000000001503',
  'a0000000-0000-4000-8000-000000001506'
);

COMMIT;
