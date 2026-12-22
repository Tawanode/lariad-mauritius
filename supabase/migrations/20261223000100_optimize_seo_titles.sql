-- Optimize SEO titles exceeding 60 characters across EN/FR public routes.
-- Non-destructive: updates only draft_title and published_title on the 8
-- over-length seo_metadata records; descriptions, canonicals, and noindex flags
-- remain untouched.

UPDATE public.seo_metadata
SET
  draft_title = 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti',
  published_title = 'L''Escale Vanille | Apartments in Fa''a''ā, Tahiti',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001501';

UPDATE public.seo_metadata
SET
  draft_title = 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti',
  published_title = 'L''Escale Vanille | Appartements à Fa''a''ā, Tahiti',
  updated_at = now()
WHERE id = '161bd256-a811-4e04-a871-73a3aa73f789';

UPDATE public.seo_metadata
SET
  draft_title = 'Things to Do in Tahiti & Nearby | L''Escale Vanille',
  published_title = 'Things to Do in Tahiti & Nearby | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001507';

UPDATE public.seo_metadata
SET
  draft_title = 'Que faire à Tahiti & environs | L''Escale Vanille',
  published_title = 'Que faire à Tahiti & environs | L''Escale Vanille',
  updated_at = now()
WHERE id = 'e1eaebea-33c6-4561-8e83-33f1e1190450';

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Iti – Ground Floor, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001502';

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Iti – Rez-de-chaussée, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = 'b3b3002b-0050-42a3-a3f1-341791e02a3b';

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Nui – Upstairs, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Nui – Upstairs, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000001503';

UPDATE public.seo_metadata
SET
  draft_title = 'Vanira Nui – Appartement étage, Tahiti | L''Escale Vanille',
  published_title = 'Vanira Nui – Appartement étage, Tahiti | L''Escale Vanille',
  updated_at = now()
WHERE id = '9759a0d2-0090-445c-9e74-0bcd846d5e31';
