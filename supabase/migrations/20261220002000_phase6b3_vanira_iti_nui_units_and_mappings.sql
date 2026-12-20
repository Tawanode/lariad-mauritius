-- =============================================================================
-- Migration 0020: Phase 6B.3 Confirmed Accommodation Identities (Vanira Iti &
--                 Vanira Nui), Physical Bookable Units (VI-1 & VN-1), Live
--                 Smoobu 1:1 Mappings, SEO Metadata, Redirects, FAQs & CMS Copy
-- =============================================================================
-- Preserves existing room_category UUIDs (...0401 and ...0402) and all FKs.
-- Creates zero fake reservations; sync_enabled remains false.

-- -----------------------------------------------------------------------------
-- 1. Update existing room_categories to confirmed Vanira Iti & Vanira Nui
-- -----------------------------------------------------------------------------
update public.room_categories
set
  slug = 'vanira-iti',
  name = 'Vanira Iti',
  category_label = 'Ground Floor Apartment',
  max_guests = 4,
  max_adults = 4,
  max_children = 3,
  bedroom_count = 1,
  bathroom_count = 1,
  bed_configuration = '2 double beds',
  short_description = 'Ground-floor self-catering apartment at L''Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.',
  full_description = 'Located on the ground floor of L''Escale Vanille in Fa''a''ā, Tahiti, Vanira Iti accommodates up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds — just 500 metres from Tahiti-Faa''a International Airport.',
  status = 'published',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000000401';

update public.room_categories
set
  slug = 'vanira-nui',
  name = 'Vanira Nui',
  category_label = 'Upstairs Apartment',
  max_guests = 4,
  max_adults = 4,
  max_children = 3,
  bedroom_count = 1,
  bathroom_count = 1,
  bed_configuration = '2 double beds',
  short_description = 'Upstairs self-catering apartment at L''Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.',
  full_description = 'Located on the upper floor of L''Escale Vanille in Fa''a''ā, Tahiti, Vanira Nui accommodates up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds — just 500 metres from Tahiti-Faa''a International Airport.',
  status = 'published',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000000402';

-- -----------------------------------------------------------------------------
-- 2. Update SEO metadata for both apartments and /rooms listing
-- -----------------------------------------------------------------------------
update public.seo_metadata
set
  published_title = 'Vanira Iti – Ground Floor Apartment in Faa''a, Tahiti | L''Escale Vanille',
  published_description = 'Stay in Vanira Iti, our ground-floor apartment at L''Escale Vanille in Fa''a''ā, Tahiti. Sleeps up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.',
  published_og_title = 'Vanira Iti – Ground Floor Apartment | L''Escale Vanille',
  published_og_description = 'Ground-floor apartment in Fa''a''ā, Tahiti accommodating up to 4 guests (1 bedroom, 1 bathroom, 2 double beds), 500 m from Tahiti-Faa''a Airport.',
  canonical_path = '/properties/lescale-vanille/rooms/vanira-iti',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001502';

update public.seo_metadata
set
  published_title = 'Vanira Nui – Upstairs Apartment in Faa''a, Tahiti | L''Escale Vanille',
  published_description = 'Stay in Vanira Nui, our upstairs apartment at L''Escale Vanille in Fa''a''ā, Tahiti. Sleeps up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.',
  published_og_title = 'Vanira Nui – Upstairs Apartment | L''Escale Vanille',
  published_og_description = 'Upstairs apartment in Fa''a''ā, Tahiti accommodating up to 4 guests (1 bedroom, 1 bathroom, 2 double beds), 500 m from Tahiti-Faa''a Airport.',
  canonical_path = '/properties/lescale-vanille/rooms/vanira-nui',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001503';

update public.seo_metadata
set
  published_description = 'Discover Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) at L''Escale Vanille in Fa''a''ā, Tahiti — each sleeping up to 4 guests, just 500 m from the airport.',
  published_og_description = 'Discover Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) at L''Escale Vanille in Fa''a''ā, Tahiti — each sleeping up to 4 guests.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001506';

-- -----------------------------------------------------------------------------
-- 3. Redirect obsolete generic room URLs to /rooms (301)
-- -----------------------------------------------------------------------------
insert into public.slug_redirects (source_path, destination_path, status_code, is_active)
select '/properties/lescale-vanille/rooms/studio-apartment', '/rooms', 301, true
where not exists (
  select 1 from public.slug_redirects
  where source_path = '/properties/lescale-vanille/rooms/studio-apartment'
);

insert into public.slug_redirects (source_path, destination_path, status_code, is_active)
select '/properties/lescale-vanille/rooms/one-bedroom-apartment', '/rooms', 301, true
where not exists (
  select 1 from public.slug_redirects
  where source_path = '/properties/lescale-vanille/rooms/one-bedroom-apartment'
);

-- -----------------------------------------------------------------------------
-- 4. Update FAQs to match Vanira Iti & Vanira Nui (up to 4 guests each)
-- -----------------------------------------------------------------------------
update public.faqs
set
  answer = 'L''Escale Vanille offers two apartments: Vanira Iti (Ground Floor Apartment) and Vanira Nui (Upstairs Apartment). Each accommodates up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001002';

update public.faqs
set
  answer = 'Yes. Both Vanira Iti and Vanira Nui include their own private bathroom.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001003';

update public.faqs
set
  question = 'What is the difference between Vanira Iti and Vanira Nui?',
  answer = 'Vanira Iti is our ground-floor apartment and Vanira Nui is our upstairs apartment. Both accommodate up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001101';

update public.faqs
set
  answer = 'Both Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) accommodate up to 4 guests each.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001102';

update public.faqs
set
  answer = 'Both Vanira Iti and Vanira Nui feature 1 bedroom with 2 double beds, accommodating up to 4 guests.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001103';

update public.faqs
set
  answer = 'Yes. Both Vanira Iti and Vanira Nui include their own private bathroom.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001104';

update public.faqs
set
  answer = 'Submit a direct enquiry for Vanira Iti or Vanira Nui via our Contact or Booking page, or message us directly on WhatsApp at +689 89 73 55 76.',
  updated_at = now()
where id = 'a0000000-0000-4000-8000-000000001108';

-- -----------------------------------------------------------------------------
-- 5. Update gallery categories and keep unverified photo captions neutral
-- -----------------------------------------------------------------------------
update public.gallery_categories
set slug = 'vanira-iti', name = 'Vanira Iti'
where id = 'a0000000-0000-4000-8000-000000000602';

update public.gallery_categories
set slug = 'vanira-nui', name = 'Vanira Nui'
where id = 'a0000000-0000-4000-8000-000000000603';

update public.gallery_items
set caption = 'Apartment — Bedroom'
where id = 'a0000000-0000-4000-8000-000000000702';

update public.gallery_items
set caption = 'Apartment — Sleeping Area'
where id = 'a0000000-0000-4000-8000-000000000703';

-- -----------------------------------------------------------------------------
-- 6. Update CMS draft sections and published snapshots for home & rooms
-- -----------------------------------------------------------------------------
update public.cms_sections
set
  draft_content = jsonb_set(
    draft_content,
    '{subheading}',
    '"Choose between Vanira Iti on the ground floor or Vanira Nui upstairs — each sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds."'::jsonb
  ),
  updated_at = now()
where id = '5bfc60c5-94f8-473b-a7b6-b3780fb4d72c';

update public.cms_sections
set
  draft_content = jsonb_set(
    draft_content,
    '{imageAlt}',
    '"L''Escale Vanille apartments in Fa''a''ā, Tahiti"'::jsonb
  ),
  updated_at = now()
where id = 'b0000000-0000-4000-8000-000000000301';

update public.cms_publications
set
  snapshot = replace(
    replace(
      snapshot::text,
      'Choose between our bright studio apartment for solo travellers and couples, or our spacious one-bedroom layout designed for families and small groups.',
      'Choose between Vanira Iti on the ground floor or Vanira Nui upstairs — each sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.'
    ),
    'Self-Catering Studio Apartment at L''Escale Vanille in Fa''a''ā, Tahiti',
    'L''Escale Vanille apartments in Fa''a''ā, Tahiti'
  )::jsonb
where page_id in (
  'a0000000-0000-4000-8000-000000001401',
  'a0000000-0000-4000-8000-000000001403'
);

-- -----------------------------------------------------------------------------
-- 7. Create the 2 confirmed physical bookable units (VI-1 & VN-1)
-- -----------------------------------------------------------------------------
insert into public.bookable_units (
  id, property_id, room_category_id, unit_code, unit_name, is_active
) values
  (
    'd0000000-0000-4000-8000-000000000601',
    'a0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000401',
    'VI-1',
    'Vanira Iti (Ground Floor)',
    true
  ),
  (
    'd0000000-0000-4000-8000-000000000602',
    'a0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000402',
    'VN-1',
    'Vanira Nui (Upstairs)',
    true
  )
on conflict (id) do update set
  unit_code = excluded.unit_code,
  unit_name = excluded.unit_name,
  room_category_id = excluded.room_category_id,
  property_id = excluded.property_id,
  is_active = true,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- 8. Record verified external Smoobu accommodations & 1:1 mappings
-- -----------------------------------------------------------------------------
insert into public.external_accommodations (
  integration_account_id, external_accommodation_id, name,
  max_occupancy, currency, timezone, room_type, is_available_externally, last_seen_at
) values
  (
    'c0000000-0000-4000-8000-000000005001', '3589667', 'Vanira Iti',
    4, 'XPF', 'Pacific/Tahiti', 'Holiday rental', true, now()
  ),
  (
    'c0000000-0000-4000-8000-000000005001', '3589666', 'Vanira Nui',
    4, 'XPF', 'Pacific/Tahiti', 'Holiday rental', true, now()
  )
on conflict (integration_account_id, external_accommodation_id) do update set
  name = excluded.name,
  max_occupancy = excluded.max_occupancy,
  currency = excluded.currency,
  timezone = excluded.timezone,
  room_type = excluded.room_type,
  is_available_externally = true,
  last_seen_at = now();

insert into public.external_accommodation_mappings (
  integration_account_id, external_accommodation_id, external_accommodation_name,
  property_id, bookable_unit_id, is_active, disabled_at, notes
) values
  (
    'c0000000-0000-4000-8000-000000005001', '3589667', 'Vanira Iti',
    'a0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000601',
    true, null, 'Client-confirmed mapping: Vanira Iti (Ground Floor) / VI-1'
  ),
  (
    'c0000000-0000-4000-8000-000000005001', '3589666', 'Vanira Nui',
    'a0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000602',
    true, null, 'Client-confirmed mapping: Vanira Nui (Upstairs) / VN-1'
  )
on conflict (integration_account_id, external_accommodation_id) do update set
  external_accommodation_name = excluded.external_accommodation_name,
  property_id = excluded.property_id,
  bookable_unit_id = excluded.bookable_unit_id,
  is_active = true,
  disabled_at = null,
  notes = excluded.notes,
  updated_at = now();

update public.integration_accounts
set last_discovery_at = now()
where id = 'c0000000-0000-4000-8000-000000005001';
