-- Phase 6B.3 Corrective Migration 0022
-- Align sleeping-bedding amenities for Vanira Iti and Vanira Nui with client-confirmed
-- configuration: 1 bedroom, 1 bathroom, 2 double beds (max 4 guests each).

BEGIN;

UPDATE public.amenities
SET
  name = '2 Double Beds with Fresh Linens',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000515';

INSERT INTO public.room_category_amenities (room_category_id, amenity_id, sort_order)
VALUES (
  'a0000000-0000-4000-8000-000000000402',
  'a0000000-0000-4000-8000-000000000515',
  1
)
ON CONFLICT (room_category_id, amenity_id) DO NOTHING;

DELETE FROM public.room_category_amenities
WHERE room_category_id = 'a0000000-0000-4000-8000-000000000402'
  AND amenity_id = 'a0000000-0000-4000-8000-000000000516';

UPDATE public.amenities
SET
  is_archived = true,
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000516';

COMMIT;
