-- Phase 6B.4 Migration 0023
-- Configure verified official Smoobu hosted booking engine URLs, add property-level
-- booking CTA label & enquiry fallback flags, expose safe non-PII RPC for public
-- room->Smoobu apartment mapping lookup, and point booking-intent CMS CTAs to /booking.
-- Does NOT import reservations, enable scheduled sync, or touch admin_users.

BEGIN;

ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS booking_cta_label text,
  ADD COLUMN IF NOT EXISTS enquiry_fallback_enabled boolean NOT NULL DEFAULT true;

-- Explicit least-privilege SELECT grants for new public display columns
GRANT SELECT (booking_cta_label, enquiry_fallback_enabled)
  ON public.properties TO anon, authenticated;

GRANT SELECT (category_label, bedroom_count, bathroom_count)
  ON public.room_categories TO anon, authenticated;

-- Safe non-PII RPC exposing ONLY published room_category_id -> active Smoobu external_accommodation_id
CREATE OR REPLACE FUNCTION public.get_public_room_smoobu_mappings()
RETURNS TABLE (
  room_category_id uuid,
  external_accommodation_id text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    rc.id AS room_category_id,
    MIN(eam.external_accommodation_id) AS external_accommodation_id
  FROM public.room_categories rc
  INNER JOIN public.bookable_units bu
    ON bu.room_category_id = rc.id
   AND bu.is_active = true
  INNER JOIN public.external_accommodation_mappings eam
    ON eam.bookable_unit_id = bu.id
   AND eam.is_active = true
  WHERE rc.status = 'published'
  GROUP BY rc.id;
$$;

REVOKE ALL ON FUNCTION public.get_public_room_smoobu_mappings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_room_smoobu_mappings() TO anon, authenticated;

-- Official verified Smoobu hosted booking engine configuration for L'Escale Vanille
UPDATE public.properties
SET
  booking_mode = 'smoobu_link',
  smoobu_booking_url = 'https://booking.smoobu.com/9A1948116',
  booking_verified_at = now(),
  booking_cta_label = 'Book Your Stay',
  enquiry_fallback_enabled = true,
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000001';

-- Verified accommodation-specific booking URLs (Vanira Iti = 3589667, Vanira Nui = 3589666)
UPDATE public.room_categories
SET
  booking_url_override = 'https://booking.smoobu.com/9A1948116?apartmentId=3589667',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000401';

UPDATE public.room_categories
SET
  booking_url_override = 'https://booking.smoobu.com/9A1948116?apartmentId=3589666',
  updated_at = now()
WHERE id = 'a0000000-0000-4000-8000-000000000402';

-- Update primary booking-intent CMS sections to /booking (preserving separate /contact links)
UPDATE public.cms_sections
SET
  draft_content = jsonb_set(
    jsonb_set(draft_content, '{primaryCta,href}', '"/booking"'::jsonb),
    '{primaryCta,label}',
    '"Book Your Stay"'::jsonb
  ),
  updated_at = now()
WHERE id IN (
  '0d6e6e3b-d8b5-4d16-9e5f-f78c271cac08', -- home hero_full
  'a9db23ff-ef03-419e-86ed-7335f4365f74', -- home cta_band (keeps secondaryCta -> /contact)
  'b0000000-0000-4000-8000-000000000301', -- rooms hero_full
  'b0000000-0000-4000-8000-000000000607', -- about cta_band
  'b0000000-0000-4000-8000-000000000203', -- properties cta_band
  'b0000000-0000-4000-8000-000000000903'  -- template-property-rooms cta_band
);

UPDATE public.cms_sections
SET
  draft_content = jsonb_set(
    jsonb_set(draft_content, '{secondaryCta,href}', '"/booking"'::jsonb),
    '{secondaryCta,label}',
    '"Book Your Stay"'::jsonb
  ),
  updated_at = now()
WHERE id IN (
  'b0000000-0000-4000-8000-000000000406', -- experiences cta_band
  'b0000000-0000-4000-8000-000000000503'  -- gallery cta_band
);

-- Sync published CMS snapshots for the updated booking-intent CTAs
UPDATE public.cms_publications
SET snapshot = replace(
  replace(
    replace(
      replace(
        snapshot::text,
        '"href": "/contact#enquiry-form", "label": "Enquire Now"',
        '"href": "/booking", "label": "Book Your Stay"'
      ),
      '"href": "/contact#enquiry-form", "label": "Enquire About Your Stay"',
      '"href": "/booking", "label": "Book Your Stay"'
    ),
    '"href":"/contact#enquiry-form","label":"Enquire Now"',
    '"href":"/booking","label":"Book Your Stay"'
  ),
  '"href":"/contact#enquiry-form","label":"Enquire About Your Stay"',
  '"href":"/booking","label":"Book Your Stay"'
)::jsonb
WHERE id IN (
  'bcaf50d1-4199-4055-8507-28b6f67634d6', -- about
  '36fa14e1-6995-4be2-8af5-1c92338d126b', -- experiences
  '16298b1f-3fde-4a1a-b649-b0e846d543ac', -- gallery
  '34e31f5c-87b3-4e48-b409-5c4d72eb9dfe', -- home
  '6ca27d5f-6d6e-49f5-a36e-16357810faaa', -- properties
  '2665245c-fa83-4aee-a0a0-323c41b1fc36', -- rooms
  'f777d1e3-7029-4e17-a4fb-c248182b8622'  -- template-property-rooms
);

COMMIT;
