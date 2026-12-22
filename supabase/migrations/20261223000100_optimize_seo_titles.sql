-- Optimize the 8 SEO titles (4 EN + 4 FR) exceeding 60 characters.
-- Transactional, idempotent, and non-destructive: updates only draft_title and
-- published_title when they differ from the target value; descriptions,
-- canonicals, and noindex flags remain untouched.

BEGIN;

UPDATE public.seo_metadata
SET
  draft_title = 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti',
  published_title = 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001501'
  AND (
    draft_title IS DISTINCT FROM 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti'
    OR published_title IS DISTINCT FROM 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti',
  published_title = 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti',
  updated_at = now()
WHERE id = '161bd256-a811-4e04-a871-73a3aa73f789'
  AND (
    draft_title IS DISTINCT FROM 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti'
    OR published_title IS DISTINCT FROM 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Things to Do in Tahiti & Nearby | L''Escale Vanille',
  published_title = 'Things to Do in Tahiti & Nearby | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001507'
  AND (
    draft_title IS DISTINCT FROM 'Things to Do in Tahiti & Nearby | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Things to Do in Tahiti & Nearby | L''Escale Vanille'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Que faire à Tahiti & environs | L''Escale Vanille',
  published_title = 'Que faire à Tahiti & environs | L''Escale Vanille',
  updated_at = now()
WHERE id = 'e1eaebea-33c6-4561-8e83-33f1e1190450'
  AND (
    draft_title IS DISTINCT FROM 'Que faire à Tahiti & environs | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Que faire à Tahiti & environs | L''Escale Vanille'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001502'
  AND (
    draft_title IS DISTINCT FROM 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = 'b3b3002b-0050-42a3-a3f1-341791e02a3b'
  AND (
    draft_title IS DISTINCT FROM 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Nui – Upstairs Apartment | L''Escale Vanille',
  published_title = 'Vanira Nui – Upstairs Apartment | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001503'
  AND (
    draft_title IS DISTINCT FROM 'Vanira Nui – Upstairs Apartment | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Vanira Nui – Upstairs Apartment | L''Escale Vanille'
  );

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Nui – Appartement à l''étage | L''Escale Vanille',
  published_title = 'Vanira Nui – Appartement à l''étage | L''Escale Vanille',
  updated_at = now()
WHERE id = '9759a0d2-0090-445c-9e74-0bcd846d5e31'
  AND (
    draft_title IS DISTINCT FROM 'Vanira Nui – Appartement à l''étage | L''Escale Vanille'
    OR published_title IS DISTINCT FROM 'Vanira Nui – Appartement à l''étage | L''Escale Vanille'
  );

COMMIT;
