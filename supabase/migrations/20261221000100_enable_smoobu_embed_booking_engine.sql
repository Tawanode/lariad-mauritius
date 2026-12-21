-- Switch L'Escale Vanille public booking experience to the official embedded
-- Smoobu Booking Engine (`BookingToolIframe.js` + `booking-tool/iframe/1948116`).
-- Preserves existing `smoobu_booking_url`, apartment mappings (Vanira Iti = 3589667,
-- Vanira Nui = 3589666), webhooks, sync schedule, and RLS policies.

BEGIN;

UPDATE public.properties
SET
  booking_mode = 'smoobu_embed',
  smoobu_embed_url = 'https://login.smoobu.com/en/booking-tool/iframe/1948116',
  booking_verified_at = now(),
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000001';

COMMIT;
