-- =============================================================================
-- Migration 0011: Idempotent, Non-Destructive Initial Seed for L'Escale Vanille
--
-- Strictly uses deterministic UUIDs and `ON CONFLICT DO NOTHING` so repeated
-- execution creates zero duplicates and NEVER overwrites future client edits.
-- Contains ONLY verified public content from `data/*.ts` and existing components.
-- Zero fabricated properties, units, prices, availability, or Smoobu IDs.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Media Assets (13 optimized local WebP assets in `public/images/`)
-- -----------------------------------------------------------------------------
insert into public.media_assets (
  id, property_id, room_category_id, source_type, visibility, storage_bucket,
  storage_path, public_url, mime_type, size_bytes, width, height, alt_text, caption
) values
  ('a0000000-0000-4000-8000-000000000101', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-exterior.webp', '/images/lescale-vanille-exterior.webp', 'image/webp', 234730, null, null,
   'Tropical exterior and garden approach of L''Escale Vanille surrounded by palm trees in Fa''a''ā, Tahiti',
   'Property Exterior & Tropical Setting'),
  ('a0000000-0000-4000-8000-000000000102', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-studio-bedroom.webp', '/images/lescale-vanille-studio-bedroom.webp', 'image/webp', 80366, null, null,
   'Double bed and bright garden-facing window inside the Self-Catering Studio Apartment at L''Escale Vanille',
   'Studio Apartment — Bedroom'),
  ('a0000000-0000-4000-8000-000000000103', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-one-bedroom-apartment.webp', '/images/lescale-vanille-one-bedroom-apartment.webp', 'image/webp', 171112, null, null,
   'One-Bedroom Holiday Apartment featuring sleeping arrangements for up to four guests at L''Escale Vanille',
   'One-Bedroom Apartment — Sleeping Area'),
  ('a0000000-0000-4000-8000-000000000104', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-private-bathroom.webp', '/images/lescale-vanille-private-bathroom.webp', 'image/webp', 58384, null, null,
   'Private en-suite bathroom with hot-water shower, vanity, and fresh towels at L''Escale Vanille',
   'Private Apartment Bathroom'),
  ('a0000000-0000-4000-8000-000000000105', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-kitchenette.webp', '/images/lescale-vanille-kitchenette.webp', 'image/webp', 131362, null, null,
   'Practical self-catering kitchenette and dining space equipped for simple meals at L''Escale Vanille',
   'Self-Catering Kitchenette & Dining'),
  ('a0000000-0000-4000-8000-000000000106', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-terrace-walkway.webp', '/images/lescale-vanille-terrace-walkway.webp', 'image/webp', 265852, null, null,
   'Covered outdoor terrace walkway framed by lush greenery overlooking the calm residential grounds',
   'Covered Outdoor Terrace'),
  ('a0000000-0000-4000-8000-000000000107', null, null, 'local_static', 'public_published', null,
   '/images/lescale-vanille-tropical-garden.webp', '/images/lescale-vanille-tropical-garden.webp', 'image/webp', 288080, null, null,
   'Shaded tropical garden and outdoor seating area surrounded by palms at L''Escale Vanille',
   'Tropical Garden & Seating'),
  ('a0000000-0000-4000-8000-000000000108', null, null, 'local_static', 'public_published', null,
   '/images/tahiti_faaa_airport.webp', '/images/tahiti_faaa_airport.webp', 'image/webp', 276856, null, null,
   'Aerial view of Tahiti-Faa''a International Airport and coastal lagoon near L''Escale Vanille',
   'Tahiti-Faa''a International Airport'),
  ('a0000000-0000-4000-8000-000000000109', null, null, 'local_static', 'public_published', null,
   '/images/papeete_town_marina.webp', '/images/papeete_town_marina.webp', 'image/webp', 306330, null, null,
   'Papeete waterfront and marina framed by green volcanic hills in Tahiti, French Polynesia',
   'Papeete Town Center & Waterfront'),
  ('a0000000-0000-4000-8000-000000000110', null, null, 'local_static', 'public_published', null,
   '/images/marche_papeete.webp', '/images/marche_papeete.webp', 'image/webp', 411590, null, null,
   'Vendors and visitors exploring produce, vanilla, and local crafts inside Marché de Papeete',
   'Marché de Papeete'),
  ('a0000000-0000-4000-8000-000000000111', null, null, 'local_static', 'public_published', null,
   '/images/vaima_shopping.webp', '/images/vaima_shopping.webp', 'image/webp', 284010, null, null,
   'Vaima Shopping Center arcade with shops and cafés in central Papeete, Tahiti',
   'Vaima Shopping Center, Papeete'),
  ('a0000000-0000-4000-8000-000000000112', null, null, 'local_static', 'public_published', null,
   '/images/pointe_venus.webp', '/images/pointe_venus.webp', 'image/webp', 248844, null, null,
   'Historic lighthouse overlooking the black-sand beach and bay at Point Venus in Mahina, Tahiti',
   'Point Venus, Mahina — Tahiti Coast'),
  ('a0000000-0000-4000-8000-000000000113', null, null, 'local_static', 'public_published', null,
   '/images/fautaua_waterfall.webp', '/images/fautaua_waterfall.webp', 'image/webp', 429984, null, null,
   'Fautaua Waterfall plunging down a lush green volcanic cliffside in Tahiti, French Polynesia',
   'Fautaua Waterfall Valley')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 2. Initial Primary Property: L'Escale Vanille
-- -----------------------------------------------------------------------------
insert into public.properties (
  id, slug, name, legal_name, licence_number, status, is_primary,
  timezone, currency, default_locale, short_description, full_description,
  address_line, city, region, postal_code, country_code,
  latitude, longitude, google_maps_url, google_maps_embed_url,
  languages, check_in_policy, check_out_policy, booking_mode,
  hero_media_id, og_media_id, published_at
) values (
  'a0000000-0000-4000-8000-000000000001',
  'lescale-vanille',
  'L''Escale Vanille',
  'L''Escale Vanille - 500m de l''aéroport',
  '4801DTO-MT',
  'published',
  true,
  'Pacific/Tahiti',
  'XPF',
  'en',
  'Self-catering holiday apartments in Faa''a, Tahiti — just 500 m from Tahiti-Faa''a International Airport',
  'Tucked along a quiet residential lane in Fa''a''ā, Tahiti, L''Escale Vanille offers self-catering accommodation just 500 metres from Tahiti-Faa''a International Airport. Hosted by Francky and Tevahine, our welcoming holiday apartments pair calm island surroundings with effortless convenience for overnight transit passengers and longer Tahiti stays alike. Each air-conditioned apartment includes a private bathroom, free high-speed Wi-Fi, and a practical kitchenette so you can prepare fresh market produce and enjoy independent holiday living at your own pace.',
  '2 Aroa Aline',
  'Faa''a',
  'Tahiti, French Polynesia',
  '98702',
  'PF',
  -17.5639439,
  -149.6113579,
  'https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia',
  'https://maps.google.com/maps?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia&t=&z=15&ie=UTF8&iwloc=&output=embed',
  array['en', 'fr'],
  'Flexible – on request',
  'Flexible – on request',
  'enquiry_only',
  'a0000000-0000-4000-8000-000000000101',
  'a0000000-0000-4000-8000-000000000101',
  now()
)
on conflict do nothing;

-- Attach property-owned media assets without overwriting future client edits
update public.media_assets
set property_id = 'a0000000-0000-4000-8000-000000000001'
where id in (
  'a0000000-0000-4000-8000-000000000101',
  'a0000000-0000-4000-8000-000000000102',
  'a0000000-0000-4000-8000-000000000103',
  'a0000000-0000-4000-8000-000000000104',
  'a0000000-0000-4000-8000-000000000105',
  'a0000000-0000-4000-8000-000000000106',
  'a0000000-0000-4000-8000-000000000107'
)
and property_id is null;

-- -----------------------------------------------------------------------------
-- 3. Property Contacts
-- -----------------------------------------------------------------------------
insert into public.property_contacts (
  id, property_id, contact_type, label, value, is_public, is_primary, sort_order
) values
  ('a0000000-0000-4000-8000-000000000201', 'a0000000-0000-4000-8000-000000000001',
   'phone', 'Phone', '+689 89 73 55 76', true, true, 1),
  ('a0000000-0000-4000-8000-000000000202', 'a0000000-0000-4000-8000-000000000001',
   'whatsapp', 'WhatsApp', 'https://wa.me/68989735576', true, true, 2),
  ('a0000000-0000-4000-8000-000000000203', 'a0000000-0000-4000-8000-000000000001',
   'directions', 'Google Maps Directions', 'https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia', true, true, 3)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 4. Property Policies (6 verified policies from `data/property.ts`)
-- -----------------------------------------------------------------------------
insert into public.property_policies (
  id, property_id, category_key, title, description, icon_key, sort_order, status
) values
  ('a0000000-0000-4000-8000-000000000301', 'a0000000-0000-4000-8000-000000000001',
   'check-in-out', 'Check-in & Check-out',
   'Check-in and check-out are flexible upon request and arranged in advance. Please share your expected arrival time when enquiring so we can confirm availability for your schedule.',
   'clock', 1, 'published'),
  ('a0000000-0000-4000-8000-000000000302', 'a0000000-0000-4000-8000-000000000001',
   'smoking', 'Smoking Policy',
   'All apartments are strictly non-smoking to keep interiors fresh for every guest. Designated outdoor smoking areas are available on the property.',
   'cigarette-off', 2, 'published'),
  ('a0000000-0000-4000-8000-000000000303', 'a0000000-0000-4000-8000-000000000001',
   'pets', 'Pet Policy',
   'Pets are allowed upon prior request and approval. Additional charges may apply, so please mention your pet before confirming a reservation.',
   'paw-print', 3, 'published'),
  ('a0000000-0000-4000-8000-000000000304', 'a0000000-0000-4000-8000-000000000001',
   'house-rules', 'House Rules',
   'No minimum age requirement for check-in. Bachelor/bachelorette parties and loud events are strictly prohibited to preserve the quiet residential neighbourhood.',
   'shield-check', 4, 'published'),
  ('a0000000-0000-4000-8000-000000000305', 'a0000000-0000-4000-8000-000000000001',
   'parking-arrival', 'Parking & Arrival Arrangements',
   'Free private on-site parking and bicycle parking are available for guests. Airport shuttle service and car or scooter rental assistance can be enquired about in advance (subject to confirmation).',
   'car', 5, 'published'),
  ('a0000000-0000-4000-8000-000000000306', 'a0000000-0000-4000-8000-000000000001',
   'reservations-languages', 'Reservations & Languages',
   'Direct enquiries are handled in English and French. For modification requests, cancellation terms, or specific stay conditions, please contact us directly before booking.',
   'languages', 6, 'published')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 5. Accommodation Categories (2 verified categories; zero fake bookable_units)
-- -----------------------------------------------------------------------------
insert into public.room_categories (
  id, property_id, slug, name, status, max_guests, max_adults, max_children,
  bed_configuration, size_sqm, short_description, full_description,
  hero_media_id, sort_order, published_at
) values
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000001',
   'studio-apartment', 'Self-Catering Studio Apartment', 'published',
   2, 2, 1, '1 Double Bed', null,
   'A bright self-catering studio apartment ideal for couples or solo travelers. Features a comfortable double bed, air conditioning, a private bathroom with shower and a kitchenette for simple meals.',
   'Tailored for solo travellers and couples, the Self-Catering Studio Apartment combines quiet residential comfort with practical independence just 500 metres from Tahiti-Faa''a International Airport. It includes one double bed with fresh bed linens, air conditioning, complimentary high-speed Wi-Fi, a private en-suite bathroom with hot-water shower and complimentary toiletries, and a private kitchenette equipped for simple meals.',
   'a0000000-0000-4000-8000-000000000102', 1, now()),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000001',
   'one-bedroom-apartment', 'One-Bedroom Holiday Apartment', 'published',
   4, 4, 3, '1 Double Bed + 2 Sofa Beds', null,
   'Perfect for small families or groups, our self-catering one-bedroom apartment sleeps up to 4 guests with 1 double bed and 2 sofa beds, a private bathroom with bath/shower and a fully equipped kitchenette.',
   'Designed for small families, friends, or longer stays in Tahiti, the One-Bedroom Holiday Apartment comfortably sleeps up to 4 guests with one double bed and two sofa beds. Guests enjoy air conditioning, complimentary high-speed Wi-Fi, a private bathroom with bath/shower, fresh towels and complimentary toiletries, plus a kitchenette for simple island meals and access to the shared tropical garden.',
   'a0000000-0000-4000-8000-000000000103', 2, now())
on conflict do nothing;

update public.media_assets
set room_category_id = 'a0000000-0000-4000-8000-000000000401'
where id = 'a0000000-0000-4000-8000-000000000102' and room_category_id is null;

update public.media_assets
set room_category_id = 'a0000000-0000-4000-8000-000000000402'
where id = 'a0000000-0000-4000-8000-000000000103' and room_category_id is null;

-- -----------------------------------------------------------------------------
-- 6. Master Amenities Catalog + Property & Room Associations
-- -----------------------------------------------------------------------------
insert into public.amenities (id, slug, name, category, icon_key, scope) values
  ('a0000000-0000-4000-8000-000000000501', 'airport-proximity', '500 m from Airport', 'location', 'plane', 'on_site'),
  ('a0000000-0000-4000-8000-000000000502', 'self-catering-kitchenette', 'Self-Catering Kitchenette', 'kitchen', 'utensils-crossed', 'private'),
  ('a0000000-0000-4000-8000-000000000503', 'private-bathroom', 'Private Bathroom', 'bathroom', 'bath', 'private'),
  ('a0000000-0000-4000-8000-000000000504', 'air-conditioning', 'Air Conditioning', 'comfort', 'wind', 'private'),
  ('a0000000-0000-4000-8000-000000000505', 'free-wifi', 'Free High-Speed Wi-Fi', 'connectivity', 'wifi', 'on_site'),
  ('a0000000-0000-4000-8000-000000000506', 'free-parking', 'Free On-Site Parking', 'parking', 'car', 'on_site'),
  ('a0000000-0000-4000-8000-000000000507', 'bicycle-parking', 'Bicycle Parking', 'parking', 'bike', 'on_site'),
  ('a0000000-0000-4000-8000-000000000508', 'tropical-garden', 'Tropical Garden & Outdoor Seating', 'outdoor', 'trees', 'shared'),
  ('a0000000-0000-4000-8000-000000000509', 'weekly-housekeeping', 'Weekly Housekeeping', 'services', 'sparkles', 'service'),
  ('a0000000-0000-4000-8000-000000000510', 'express-checkin', 'Private & Express Check-in / Check-out', 'services', 'clock', 'service'),
  ('a0000000-0000-4000-8000-000000000511', 'airport-shuttle', 'Airport Shuttle Assistance', 'transport', 'plane', 'service'),
  ('a0000000-0000-4000-8000-000000000512', 'rental-assistance', 'Car & Scooter Rental Assistance', 'transport', 'car', 'service'),
  ('a0000000-0000-4000-8000-000000000513', 'cctv-security', '24/7 Exterior & Common Area CCTV', 'safety', 'shield-check', 'safety'),
  ('a0000000-0000-4000-8000-000000000514', 'toiletries-towels', 'Complimentary Toiletries & Towels', 'bathroom', 'sparkles', 'private'),
  ('a0000000-0000-4000-8000-000000000515', 'double-bed-linens', '1 Double Bed with Fresh Linens', 'sleeping', 'bed-double', 'private'),
  ('a0000000-0000-4000-8000-000000000516', 'double-and-sofa-beds', '1 Double Bed & 2 Sofa Beds', 'sleeping', 'bed-double', 'private'),
  ('a0000000-0000-4000-8000-000000000517', 'bath-shower', 'Private Bathroom with Bath/Shower', 'bathroom', 'bath', 'private'),
  ('a0000000-0000-4000-8000-000000000518', 'shower-bathroom', 'Private Bathroom with Shower', 'bathroom', 'bath', 'private')
on conflict do nothing;

insert into public.property_amenities (property_id, amenity_id, sort_order) values
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000501', 1),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000502', 2),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000503', 3),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000504', 4),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000505', 5),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000506', 6),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000507', 7),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000508', 8),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000509', 9),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000510', 10),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000511', 11),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000512', 12),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000513', 13)
on conflict do nothing;

insert into public.room_category_amenities (room_category_id, amenity_id, sort_order) values
  -- Studio Apartment
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000515', 1),
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000518', 2),
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000504', 3),
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000502', 4),
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000514', 5),
  ('a0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000505', 6),
  -- One-Bedroom Holiday Apartment
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000516', 1),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000517', 2),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000504', 3),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000502', 4),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000514', 5),
  ('a0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000505', 6)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 7. Gallery Categories & Published Gallery Items (12 unique entries)
-- -----------------------------------------------------------------------------
insert into public.gallery_categories (id, slug, name, sort_order) values
  ('a0000000-0000-4000-8000-000000000601', 'property-exterior', 'Property & Exterior', 1),
  ('a0000000-0000-4000-8000-000000000602', 'studio-apartment', 'Studio Apartment', 2),
  ('a0000000-0000-4000-8000-000000000603', 'one-bedroom-apartment', 'One-Bedroom Apartment', 3),
  ('a0000000-0000-4000-8000-000000000604', 'facilities-amenities', 'Facilities & Amenities', 4),
  ('a0000000-0000-4000-8000-000000000605', 'tahiti-experiences', 'Tahiti Experiences', 5)
on conflict do nothing;

insert into public.gallery_items (
  id, property_id, room_category_id, gallery_category_id, media_asset_id,
  caption, is_featured, sort_order, status
) values
  ('a0000000-0000-4000-8000-000000000701', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000601', 'a0000000-0000-4000-8000-000000000101',
   'Property Exterior & Tropical Setting', true, 1, 'published'),
  ('a0000000-0000-4000-8000-000000000702', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000401',
   'a0000000-0000-4000-8000-000000000602', 'a0000000-0000-4000-8000-000000000102',
   'Studio Apartment — Bedroom', false, 2, 'published'),
  ('a0000000-0000-4000-8000-000000000703', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000402',
   'a0000000-0000-4000-8000-000000000603', 'a0000000-0000-4000-8000-000000000103',
   'One-Bedroom Apartment — Sleeping Area', false, 3, 'published'),
  ('a0000000-0000-4000-8000-000000000704', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000604', 'a0000000-0000-4000-8000-000000000104',
   'Private Apartment Bathroom', false, 4, 'published'),
  ('a0000000-0000-4000-8000-000000000705', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000604', 'a0000000-0000-4000-8000-000000000105',
   'Self-Catering Kitchenette & Dining', false, 5, 'published'),
  ('a0000000-0000-4000-8000-000000000706', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000601', 'a0000000-0000-4000-8000-000000000106',
   'Covered Outdoor Terrace', false, 6, 'published'),
  ('a0000000-0000-4000-8000-000000000707', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000601', 'a0000000-0000-4000-8000-000000000107',
   'Tropical Garden & Seating', false, 7, 'published'),
  ('a0000000-0000-4000-8000-000000000708', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000112',
   'Point Venus, Mahina — Tahiti Coast', true, 8, 'published'),
  ('a0000000-0000-4000-8000-000000000709', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000109',
   'Papeete Town Center & Waterfront', false, 9, 'published'),
  ('a0000000-0000-4000-8000-000000000710', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000110',
   'Marché de Papeete', false, 10, 'published'),
  ('a0000000-0000-4000-8000-000000000711', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000111',
   'Vaima Shopping Center, Papeete', false, 11, 'published'),
  ('a0000000-0000-4000-8000-000000000712', 'a0000000-0000-4000-8000-000000000001', null,
   'a0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000113',
   'Fautaua Waterfall Valley', false, 12, 'published')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 8. Experiences (6 verified entries from `data/experiences.ts`) & Links
-- -----------------------------------------------------------------------------
insert into public.experiences (
  id, slug, title, category, description, distance_label, travel_time_label,
  directions_url, media_asset_id, sort_order, status
) values
  ('a0000000-0000-4000-8000-000000000801', 'tahiti-faa-a-airport',
   'Tahiti-Faa''a International Airport', 'International Airport',
   'Just 500 m from the apartments — about a 7-minute walk — making arrivals and departures effortless.',
   '500 m', '~7-min walk',
   'https://www.google.com/maps/search/?api=1&query=Tahiti-Faa%27a+International+Airport',
   'a0000000-0000-4000-8000-000000000108', 1, 'published'),
  ('a0000000-0000-4000-8000-000000000802', 'papeete-town-center',
   'Papeete Town Center', 'Town Center & Waterfront',
   'Discover the capital''s waterfront, shops, cafés, and restaurants a short drive from Faa''a.',
   '~7 km', '12-min drive',
   'https://www.google.com/maps/search/?api=1&query=Papeete+Town+Center,+Tahiti,+French+Polynesia',
   'a0000000-0000-4000-8000-000000000109', 2, 'published'),
  ('a0000000-0000-4000-8000-000000000803', 'marche-de-papeete',
   'Marché de Papeete', 'Local Market & Crafts',
   'Tahiti''s vibrant central market for fresh produce, black pearls, vanilla, and local crafts.',
   '~7 km', '12-min drive',
   'https://www.google.com/maps/search/?api=1&query=March%C3%A9+de+Papeete,+Tahiti,+French+Polynesia',
   'a0000000-0000-4000-8000-000000000110', 3, 'published'),
  ('a0000000-0000-4000-8000-000000000804', 'vaima-shopping-center',
   'Vaima Shopping Center', 'Shopping & Dining',
   'Shops, restaurants, and duty-free boutiques in the heart of Papeete.',
   '~7 km', '12-min drive',
   'https://www.google.com/maps/search/?api=1&query=Centre+Vaima,+Papeete,+Tahiti,+French+Polynesia',
   'a0000000-0000-4000-8000-000000000111', 4, 'published'),
  ('a0000000-0000-4000-8000-000000000805', 'point-venus',
   'Point Venus, Mahina', 'Lighthouse & Black-Sand Beach',
   'Historic lighthouse site and black sand beach on Tahiti''s north-east coast.',
   '~20 km', '30-min drive',
   'https://www.google.com/maps/search/?api=1&query=Pointe+V%C3%A9nus,+Mahina,+Tahiti,+French+Polynesia',
   'a0000000-0000-4000-8000-000000000112', 5, 'published'),
  ('a0000000-0000-4000-8000-000000000806', 'fautaua-waterfall',
   'Fautaua Waterfall', 'Valley & Waterfall Hike',
   'A scenic hike through a lush Tahitian valley to one of the island''s most impressive waterfalls.',
   '~12 km', '20-min drive',
   'https://www.google.com/maps/search/?api=1&query=Cascade+de+Fautaua,+Tahiti,+French+Polynesia',
   'a0000000-0000-4000-8000-000000000113', 6, 'published')
on conflict do nothing;

insert into public.property_experiences (property_id, experience_id, sort_order) values
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000801', 1),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000802', 2),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000803', 3),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000804', 4),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000805', 5),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000806', 6)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 9. Reviews / Guest Highlight Themes (3 verified entries from `data/reviews.ts`)
-- -----------------------------------------------------------------------------
insert into public.reviews (
  id, property_id, title, author_name, source_label, quote, rating, sort_order, status
) values
  ('a0000000-0000-4000-8000-000000000901', 'a0000000-0000-4000-8000-000000000001',
   'Clean & Comfortable Apartments', null, 'Google Guest Review',
   'Well-maintained, exceptionally clean apartments with reliable air conditioning and spotless private bathrooms. Everything felt fresh, welcoming, and thoughtfully prepared after a long flight to Tahiti.',
   5.0, 1, 'published'),
  ('a0000000-0000-4000-8000-000000000902', 'a0000000-0000-4000-8000-000000000001',
   'Quiet Yet Convenient Location', null, 'Google Guest Review',
   'Tucked in a quiet residential area of Faa''a, yet only 500 m from Tahiti-Faa''a International Airport. The perfect balance between peaceful rest and travel convenience.',
   5.0, 2, 'published'),
  ('a0000000-0000-4000-8000-000000000903', 'a0000000-0000-4000-8000-000000000001',
   'Warm & Attentive Hosts', null, 'Google Guest Review',
   'Francky and Tevahine are incredibly attentive, kind, and helpful, making our Tahiti stay completely effortless. From local tips to airport transfers, staying at L''Escale Vanille felt like visiting family.',
   5.0, 3, 'published')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 10. FAQs (Homepage, Rooms, Experiences, Contact)
-- -----------------------------------------------------------------------------
insert into public.faqs (
  id, property_id, page_scope, question, answer, cta_label, cta_href, sort_order, status
) values
  -- Homepage FAQs
  ('a0000000-0000-4000-8000-000000001001', 'a0000000-0000-4000-8000-000000000001', 'home',
   'How far is L''Escale Vanille from Tahiti-Faa''a Airport?',
   'L''Escale Vanille is located 500 metres (roughly a 7-minute walk) from Tahiti-Faa''a International Airport at 2 Aroa Aline in Fa''a''ā. Airport shuttle service can also be arranged on request.',
   'View arrival and nearby distances', '/experiences', 1, 'published'),
  ('a0000000-0000-4000-8000-000000001002', 'a0000000-0000-4000-8000-000000000001', 'home',
   'What accommodation options are available?',
   'Guests can choose between a Self-Catering Studio Apartment sleeping up to 2 guests (with one double bed) and a One-Bedroom Holiday Apartment sleeping up to 4 guests (with one double bed and two sofa beds).',
   'Explore our apartments', '/rooms', 2, 'published'),
  ('a0000000-0000-4000-8000-000000001003', 'a0000000-0000-4000-8000-000000000001', 'home',
   'Do the apartments have private bathrooms?',
   'Yes. Both the Studio Apartment and One-Bedroom Holiday Apartment include a private en-suite bathroom with a hot-water shower, fresh towels, and complimentary toiletries.',
   null, null, 3, 'published'),
  ('a0000000-0000-4000-8000-000000001004', 'a0000000-0000-4000-8000-000000000001', 'home',
   'Are self-catering facilities available?',
   'Yes. Each apartment features air conditioning and its own kitchenette equipped for preparing simple meals, along with free high-speed Wi-Fi and access to the tropical garden.',
   null, null, 4, 'published'),
  ('a0000000-0000-4000-8000-000000001005', 'a0000000-0000-4000-8000-000000000001', 'home',
   'Is the accommodation suitable for overnight transit stays?',
   'Yes. Because the property sits just 500 metres from Tahiti-Faa''a International Airport in a quiet residential neighbourhood, it is well suited for overnight transit stops, early departures, and longer stays in Tahiti.',
   null, null, 5, 'published'),
  ('a0000000-0000-4000-8000-000000001006', 'a0000000-0000-4000-8000-000000000001', 'home',
   'What are the check-in and check-out times?',
   'Check-in and check-out are flexible and arranged on request directly with your hosts, Francky and Tevahine, so arrivals and departures align smoothly with your flight schedule.',
   null, null, 6, 'published'),
  ('a0000000-0000-4000-8000-000000001007', 'a0000000-0000-4000-8000-000000000001', 'home',
   'How far is the property from Papeete?',
   'Papeete Town Center, Marché de Papeete, and Vaima Shopping Center are approximately 7 km away—about a 12-minute drive from Fa''a''ā. Free private on-site parking and car or scooter rental assistance are available.',
   'Explore Papeete and Tahiti attractions', '/experiences', 7, 'published'),
  ('a0000000-0000-4000-8000-000000001008', 'a0000000-0000-4000-8000-000000000001', 'home',
   'How can guests enquire or book directly with L''Escale Vanille?',
   'You can check availability directly through our online enquiry form or contact Francky and Tevahine by phone or WhatsApp at +689 89 73 55 76.',
   'Visit Contact & Policies', '/contact', 8, 'published'),

  -- Rooms FAQs
  ('a0000000-0000-4000-8000-000000001101', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'What is the difference between the studio and one-bedroom apartment?',
   'The Self-Catering Studio Apartment is tailored for solo travellers or couples (up to 2 guests) with one double bed, whereas the One-Bedroom Holiday Apartment accommodates families or small groups of up to 4 guests with one double bed and two sofa beds.',
   'Compare both apartments side by side', '#compare-apartments', 1, 'published'),
  ('a0000000-0000-4000-8000-000000001102', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'How many guests can each apartment accommodate?',
   'The Self-Catering Studio Apartment sleeps up to 2 guests, and the One-Bedroom Holiday Apartment sleeps up to 4 guests.',
   null, null, 2, 'published'),
  ('a0000000-0000-4000-8000-000000001103', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'What bed configurations are available?',
   'Our Studio Apartment includes 1 double bed with fresh bed linens. Our One-Bedroom Holiday Apartment provides 1 double bed plus 2 sofa beds.',
   null, null, 3, 'published'),
  ('a0000000-0000-4000-8000-000000001104', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'Do both apartments have private bathrooms?',
   'Yes. Both accommodation options feature their own private bathroom equipped with a shower (plus bath/shower in the one-bedroom apartment), bath towels, and complimentary toiletries.',
   null, null, 4, 'published'),
  ('a0000000-0000-4000-8000-000000001105', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'Are the kitchenettes private or shared?',
   'Every apartment includes its own private kitchenette equipped for preparing simple meals, while outdoor garden seating and lounging spaces are shared among guests.',
   null, null, 5, 'published'),
  ('a0000000-0000-4000-8000-000000001106', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'Are the apartments air-conditioned and equipped with Wi-Fi?',
   'Yes. Both apartments feature air conditioning and complimentary high-speed Wi-Fi throughout the rooms and common areas.',
   null, null, 6, 'published'),
  ('a0000000-0000-4000-8000-000000001107', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'Is on-site parking available for guests?',
   'Yes. Guests have access to free private on-site parking as well as dedicated bicycle parking during their stay.',
   null, null, 7, 'published'),
  ('a0000000-0000-4000-8000-000000001108', 'a0000000-0000-4000-8000-000000000001', 'rooms',
   'How can guests check apartment availability and book directly?',
   'Select either Enquire About Studio or Enquire About Apartment on this page to open the enquiry form with your preferred apartment selected, or reach out via phone or WhatsApp at +689 89 73 55 76.',
   'Go to Contact & Enquiries', '/contact', 8, 'published'),

  -- Experiences FAQs
  ('a0000000-0000-4000-8000-000000001201', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'What can I do near L''Escale Vanille?',
   'From Fa''a''ā, guests can easily reach Papeete Town Center, Marché de Papeete, and Vaima Shopping Center (each approximately 7 km / 12 minutes by car), as well as Fautaua Waterfall (~12 km) and Point Venus in Mahina (~20 km).',
   'Browse nearby attractions', '#attractions', 1, 'published'),
  ('a0000000-0000-4000-8000-000000001202', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'How far is the property from Tahiti-Faa''a Airport?',
   'L''Escale Vanille sits approximately 500 metres (around a 7-minute walk) from Tahiti-Faa''a International Airport at 2 Aroa Aline in Fa''a''ā. Shuttle arrangements can also be requested directly through the hosts.',
   'View airport arrival information', '#airport-access', 2, 'published'),
  ('a0000000-0000-4000-8000-000000001203', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'How can I travel from Fa''a''ā to Papeete?',
   'Papeete Town Center is roughly 7 km away (about a 12-minute drive). Visitors typically travel by rental car, scooter, or independent taxi. Free private on-site parking and bicycle parking are available if you hire a vehicle.',
   null, null, 3, 'published'),
  ('a0000000-0000-4000-8000-000000001204', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'What can I do during a short Tahiti stopover?',
   'Depending on flight timings and buffer allowance for airport procedures, guests with several spare hours often visit Papeete''s waterfront, browse Marché de Papeete, or rest quietly in our tropical garden between flights.',
   null, null, 4, 'published'),
  ('a0000000-0000-4000-8000-000000001205', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'Are beaches accessible from the property?',
   'Yes. Point Venus in Mahina offers a historic lighthouse site and black sand beach approximately 20 km (~30 minutes by car) along Tahiti''s north-east coast, alongside west-coast shoreline stops reachable by car or scooter.',
   null, null, 5, 'published'),
  ('a0000000-0000-4000-8000-000000001206', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'Where can I explore local markets and shopping in Tahiti?',
   'Marché de Papeete (~7 km) is Tahiti''s vibrant central market for fresh produce, vanilla, black pearls, and local crafts. Nearby Vaima Shopping Center also offers shops, boutiques, and cafés in central Papeete.',
   null, null, 6, 'published'),
  ('a0000000-0000-4000-8000-000000001207', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'Can hosts Francky and Tevahine assist with local recommendations or transport?',
   'Yes. Your hosts are happy to share local tips for exploring Tahiti and Moorea, help coordinate car or scooter rentals, and arrange airport shuttle transfers on request.',
   'Contact the property', '/contact', 7, 'published'),
  ('a0000000-0000-4000-8000-000000001208', 'a0000000-0000-4000-8000-000000000001', 'experiences',
   'Are the attractions and itineraries organized tours by L''Escale Vanille?',
   'No. All destinations, beaches, markets, and suggested itineraries on this page are independent travel recommendations to help you plan your stay. L''Escale Vanille provides self-catering holiday accommodation in Fa''a''ā rather than guided tours.',
   'Explore our self-catering apartments', '/rooms', 8, 'published'),

  -- Contact FAQs
  ('a0000000-0000-4000-8000-000000001301', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'How can I book directly with L''Escale Vanille?',
   'Use the enquiry form on this page to send your preferred apartment, dates, and guest count via WhatsApp, or call us directly at +689 89 73 55 76. Sending an enquiry is the first step—availability and booking confirmation are arranged directly with you.',
   'Explore our apartments', '/rooms', 1, 'published'),
  ('a0000000-0000-4000-8000-000000001302', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'What are your check-in and check-out arrangements?',
   'Check-in and check-out times are flexible upon request and are coordinated in advance based on your arrival and departure schedule. Please share your expected arrival time when enquiring so arrangements can be confirmed.',
   null, null, 2, 'published'),
  ('a0000000-0000-4000-8000-000000001303', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'Can I request an early or late arrival?',
   'Yes, early check-in or late arrival requests can be submitted through the enquiry form or via WhatsApp. Approval depends on apartment availability and must be confirmed before travel.',
   null, null, 3, 'published'),
  ('a0000000-0000-4000-8000-000000001304', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'How can I enquire about airport transportation?',
   'L''Escale Vanille is approximately 500 metres from Tahiti-Faa''a International Airport. You can enquire about airport shuttle arrangements or car and scooter rental assistance when messaging us on WhatsApp or in the special requests field.',
   null, null, 4, 'published'),
  ('a0000000-0000-4000-8000-000000001305', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'Are pets allowed at the property?',
   'Pets may be allowed upon prior request, and additional charges may apply. Please mention your pet in your enquiry before confirming a reservation so approval and any applicable conditions can be shared.',
   null, null, 5, 'published'),
  ('a0000000-0000-4000-8000-000000001306', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'How can I modify an existing reservation or ask about cancellation conditions?',
   'For changes to an existing stay, cancellation terms, or refund questions, please contact us directly by phone or WhatsApp at +689 89 73 55 76 so we can confirm the conditions applicable to your booking.',
   null, null, 6, 'published'),
  ('a0000000-0000-4000-8000-000000001307', 'a0000000-0000-4000-8000-000000000001', 'contact',
   'How can I obtain directions or speak to someone directly?',
   'Our full address is 2 Aroa Aline, 98702 Faa''a, Tahiti, French Polynesia. You can open Google Maps directions in the location section below, message us on WhatsApp, or call +689 89 73 55 76. English and French are spoken.',
   'Jump to map & directions', '#contact-location', 7, 'published')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 11. CMS Pages Registry (Core Public Routes)
-- -----------------------------------------------------------------------------
insert into public.cms_pages (id, property_id, slug, page_type, title, status, published_at) values
  ('a0000000-0000-4000-8000-000000001401', null, 'home', 'home', 'Home', 'published', now()),
  ('a0000000-0000-4000-8000-000000001402', null, 'properties', 'properties_index', 'Our Properties', 'published', now()),
  ('a0000000-0000-4000-8000-000000001403', null, 'rooms', 'rooms', 'Rooms & Accommodation', 'published', now()),
  ('a0000000-0000-4000-8000-000000001404', null, 'experiences', 'experiences', 'Island Experiences', 'published', now()),
  ('a0000000-0000-4000-8000-000000001405', null, 'gallery', 'gallery', 'Gallery', 'published', now()),
  ('a0000000-0000-4000-8000-000000001406', null, 'about', 'about', 'About Us', 'published', now()),
  ('a0000000-0000-4000-8000-000000001407', null, 'contact', 'contact', 'Contact & Reservations', 'published', now())
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 12. Published SEO Metadata (Property, Rooms & Core Pages)
-- -----------------------------------------------------------------------------
insert into public.seo_metadata (
  id, entity_type, entity_id, locale,
  draft_title, draft_description, published_title, published_description,
  canonical_path, og_media_id, noindex, status
) values
  ('a0000000-0000-4000-8000-000000001501', 'property', 'a0000000-0000-4000-8000-000000000001', 'en',
   'L''Escale Vanille | Self-Catering Apartments in Fa''a''ā, Tahiti',
   'Stay at L''Escale Vanille in Fa''a''ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa''a Airport.',
   'L''Escale Vanille | Self-Catering Apartments in Fa''a''ā, Tahiti',
   'Stay at L''Escale Vanille in Fa''a''ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa''a Airport.',
   '/properties/lescale-vanille', 'a0000000-0000-4000-8000-000000000101', false, 'published'),
  ('a0000000-0000-4000-8000-000000001502', 'room_category', 'a0000000-0000-4000-8000-000000000401', 'en',
   'Self-Catering Studio Apartment | L''Escale Vanille, Tahiti',
   'Bright self-catering studio apartment for up to 2 guests in Fa''a''ā, Tahiti, with a double bed, air conditioning, private bathroom, and kitchenette.',
   'Self-Catering Studio Apartment | L''Escale Vanille, Tahiti',
   'Bright self-catering studio apartment for up to 2 guests in Fa''a''ā, Tahiti, with a double bed, air conditioning, private bathroom, and kitchenette.',
   '/properties/lescale-vanille/rooms/studio-apartment', 'a0000000-0000-4000-8000-000000000102', false, 'published'),
  ('a0000000-0000-4000-8000-000000001503', 'room_category', 'a0000000-0000-4000-8000-000000000402', 'en',
   'One-Bedroom Holiday Apartment | L''Escale Vanille, Tahiti',
   'Spacious self-catering one-bedroom apartment sleeping up to 4 guests in Fa''a''ā, Tahiti, with 1 double bed, 2 sofa beds, private bathroom, and kitchenette.',
   'One-Bedroom Holiday Apartment | L''Escale Vanille, Tahiti',
   'Spacious self-catering one-bedroom apartment sleeping up to 4 guests in Fa''a''ā, Tahiti, with 1 double bed, 2 sofa beds, private bathroom, and kitchenette.',
   '/properties/lescale-vanille/rooms/one-bedroom-apartment', 'a0000000-0000-4000-8000-000000000103', false, 'published'),
  ('a0000000-0000-4000-8000-000000001504', 'cms_page', 'a0000000-0000-4000-8000-000000001401', 'en',
   'L''Escale Vanille | Accommodation Near Tahiti Airport',
   'Stay at L''Escale Vanille in Fa''a''ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa''a Airport.',
   'L''Escale Vanille | Accommodation Near Tahiti Airport',
   'Stay at L''Escale Vanille in Fa''a''ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa''a Airport.',
   '/', 'a0000000-0000-4000-8000-000000000101', false, 'published'),
  ('a0000000-0000-4000-8000-000000001505', 'cms_page', 'a0000000-0000-4000-8000-000000001402', 'en',
   'Our Properties in French Polynesia | L''Escale Vanille',
   'Browse published self-catering properties and island stays managed by L''Escale Vanille in French Polynesia.',
   'Our Properties in French Polynesia | L''Escale Vanille',
   'Browse published self-catering properties and island stays managed by L''Escale Vanille in French Polynesia.',
   '/properties', 'a0000000-0000-4000-8000-000000000101', false, 'published'),
  ('a0000000-0000-4000-8000-000000001506', 'cms_page', 'a0000000-0000-4000-8000-000000001403', 'en',
   'Self-Catering Apartments in Tahiti | L''Escale Vanille',
   'Discover studio and one-bedroom holiday apartments in Fa''a''ā, Tahiti, with private bathrooms and kitchenettes, just 500 metres from Tahiti Airport.',
   'Self-Catering Apartments in Tahiti | L''Escale Vanille',
   'Discover studio and one-bedroom holiday apartments in Fa''a''ā, Tahiti, with private bathrooms and kitchenettes, just 500 metres from Tahiti Airport.',
   '/rooms', 'a0000000-0000-4000-8000-000000000102', false, 'published'),
  ('a0000000-0000-4000-8000-000000001507', 'cms_page', 'a0000000-0000-4000-8000-000000001404', 'en',
   'Things to Do in Tahiti & Nearby Attractions | L''Escale Vanille',
   'Explore Tahiti''s beaches, local markets, natural attractions and Papeete highlights. Plan your island experience from L''Escale Vanille in Fa''a''ā.',
   'Things to Do in Tahiti & Nearby Attractions | L''Escale Vanille',
   'Explore Tahiti''s beaches, local markets, natural attractions and Papeete highlights. Plan your island experience from L''Escale Vanille in Fa''a''ā.',
   '/experiences', 'a0000000-0000-4000-8000-000000000112', false, 'published'),
  ('a0000000-0000-4000-8000-000000001508', 'cms_page', 'a0000000-0000-4000-8000-000000001405', 'en',
   'Photo Gallery – L''Escale Vanille, Tahiti Accommodation',
   'Explore photographs of L''Escale Vanille''s self-catering apartments, private bathrooms, kitchenettes and tropical surroundings in Fa''a''ā, Tahiti.',
   'Photo Gallery – L''Escale Vanille, Tahiti Accommodation',
   'Explore photographs of L''Escale Vanille''s self-catering apartments, private bathrooms, kitchenettes and tropical surroundings in Fa''a''ā, Tahiti.',
   '/gallery', 'a0000000-0000-4000-8000-000000000101', false, 'published'),
  ('a0000000-0000-4000-8000-000000001509', 'cms_page', 'a0000000-0000-4000-8000-000000001406', 'en',
   'About L''Escale Vanille | Accommodation in Tahiti',
   'Discover L''Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa''a''ā, Tahiti, French Polynesia.',
   'About L''Escale Vanille | Accommodation in Tahiti',
   'Discover L''Escale Vanille, our peaceful self-catering apartments, comfortable facilities and convenient location in Fa''a''ā, Tahiti, French Polynesia.',
   '/about', 'a0000000-0000-4000-8000-000000000107', false, 'published'),
  ('a0000000-0000-4000-8000-000000001510', 'cms_page', 'a0000000-0000-4000-8000-000000001407', 'en',
   'Contact & Reservations | L''Escale Vanille, Tahiti',
   'Contact L''Escale Vanille in Fa''a''ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa''a Airport.',
   'Contact & Reservations | L''Escale Vanille, Tahiti',
   'Contact L''Escale Vanille in Fa''a''ā, Tahiti for apartment enquiries, direct reservations, arrival information and directions near Tahiti-Faa''a Airport.',
   '/contact', 'a0000000-0000-4000-8000-000000000101', false, 'published')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 13. Navigation Items (`header`, `footer_explore`, `footer_legal`)
-- -----------------------------------------------------------------------------
insert into public.navigation_items (id, location, label, href, sort_order, is_visible) values
  -- Header navigation (7 links including Our Properties)
  ('a0000000-0000-4000-8000-000000001601', 'header', 'Home', '/', 1, true),
  ('a0000000-0000-4000-8000-000000001602', 'header', 'Our Properties', '/properties', 2, true),
  ('a0000000-0000-4000-8000-000000001603', 'header', 'Rooms', '/rooms', 3, true),
  ('a0000000-0000-4000-8000-000000001604', 'header', 'Island Experiences', '/experiences', 4, true),
  ('a0000000-0000-4000-8000-000000001605', 'header', 'Gallery', '/gallery', 5, true),
  ('a0000000-0000-4000-8000-000000001606', 'header', 'About', '/about', 6, true),
  ('a0000000-0000-4000-8000-000000001607', 'header', 'Contact', '/contact', 7, true),
  -- Footer explore
  ('a0000000-0000-4000-8000-000000001611', 'footer_explore', 'Home', '/', 1, true),
  ('a0000000-0000-4000-8000-000000001612', 'footer_explore', 'Our Properties', '/properties', 2, true),
  ('a0000000-0000-4000-8000-000000001613', 'footer_explore', 'Rooms & Accommodation', '/rooms', 3, true),
  ('a0000000-0000-4000-8000-000000001614', 'footer_explore', 'Island Experiences', '/experiences', 4, true),
  ('a0000000-0000-4000-8000-000000001615', 'footer_explore', 'Gallery', '/gallery', 5, true),
  ('a0000000-0000-4000-8000-000000001616', 'footer_explore', 'About', '/about', 6, true),
  ('a0000000-0000-4000-8000-000000001617', 'footer_explore', 'Contact', '/contact', 7, true),
  -- Footer legal / quick links
  ('a0000000-0000-4000-8000-000000001621', 'footer_legal', 'About', '/about', 1, true),
  ('a0000000-0000-4000-8000-000000001622', 'footer_legal', 'Accommodation', '/rooms', 2, true),
  ('a0000000-0000-4000-8000-000000001623', 'footer_legal', 'Experiences', '/experiences', 3, true),
  ('a0000000-0000-4000-8000-000000001624', 'footer_legal', 'Contact & Policies', '/contact', 4, true)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 14. Public Site Settings
-- -----------------------------------------------------------------------------
insert into public.site_settings (id, setting_key, value, is_public) values
  ('a0000000-0000-4000-8000-000000001701', 'public_brand',
   jsonb_build_object(
     'brandName', 'L''Escale Vanille',
     'siteName', 'L''Escale Vanille - 500m de l''aéroport',
     'propertyType', 'Self-Catering Holiday Apartments (License 4801DTO-MT)',
     'defaultLocale', 'en',
     'languagesLabel', 'English and French',
     'tagline', 'Self-catering holiday apartments in Fa''a''ā, Tahiti — 500 metres from Tahiti-Faa''a International Airport.'
   ),
   true)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 15. Published Media References (Safe Lifecycle Tracking & Room Galleries)
-- -----------------------------------------------------------------------------
insert into public.media_references (
  id, media_asset_id, entity_type, entity_id, field_name, is_published
) values
  -- Property hero & OG
  ('a0000000-0000-4000-8000-000000001801', 'a0000000-0000-4000-8000-000000000101', 'property', 'a0000000-0000-4000-8000-000000000001', 'hero_media', true),
  ('a0000000-0000-4000-8000-000000001802', 'a0000000-0000-4000-8000-000000000101', 'property', 'a0000000-0000-4000-8000-000000000001', 'og_media', true),
  -- Studio Apartment gallery (3 verified photos)
  ('a0000000-0000-4000-8000-000000001803', 'a0000000-0000-4000-8000-000000000102', 'room_category', 'a0000000-0000-4000-8000-000000000401', 'gallery_1', true),
  ('a0000000-0000-4000-8000-000000001804', 'a0000000-0000-4000-8000-000000000105', 'room_category', 'a0000000-0000-4000-8000-000000000401', 'gallery_2', true),
  ('a0000000-0000-4000-8000-000000001805', 'a0000000-0000-4000-8000-000000000104', 'room_category', 'a0000000-0000-4000-8000-000000000401', 'gallery_3', true),
  -- One-Bedroom Holiday Apartment gallery (3 verified photos)
  ('a0000000-0000-4000-8000-000000001806', 'a0000000-0000-4000-8000-000000000103', 'room_category', 'a0000000-0000-4000-8000-000000000402', 'gallery_1', true),
  ('a0000000-0000-4000-8000-000000001807', 'a0000000-0000-4000-8000-000000000106', 'room_category', 'a0000000-0000-4000-8000-000000000402', 'gallery_2', true),
  ('a0000000-0000-4000-8000-000000001808', 'a0000000-0000-4000-8000-000000000107', 'room_category', 'a0000000-0000-4000-8000-000000000402', 'gallery_3', true),
  -- Gallery items (12 references)
  ('a0000000-0000-4000-8000-000000001811', 'a0000000-0000-4000-8000-000000000101', 'gallery_item', 'a0000000-0000-4000-8000-000000000701', 'image', true),
  ('a0000000-0000-4000-8000-000000001812', 'a0000000-0000-4000-8000-000000000102', 'gallery_item', 'a0000000-0000-4000-8000-000000000702', 'image', true),
  ('a0000000-0000-4000-8000-000000001813', 'a0000000-0000-4000-8000-000000000103', 'gallery_item', 'a0000000-0000-4000-8000-000000000703', 'image', true),
  ('a0000000-0000-4000-8000-000000001814', 'a0000000-0000-4000-8000-000000000104', 'gallery_item', 'a0000000-0000-4000-8000-000000000704', 'image', true),
  ('a0000000-0000-4000-8000-000000001815', 'a0000000-0000-4000-8000-000000000105', 'gallery_item', 'a0000000-0000-4000-8000-000000000705', 'image', true),
  ('a0000000-0000-4000-8000-000000001816', 'a0000000-0000-4000-8000-000000000106', 'gallery_item', 'a0000000-0000-4000-8000-000000000706', 'image', true),
  ('a0000000-0000-4000-8000-000000001817', 'a0000000-0000-4000-8000-000000000107', 'gallery_item', 'a0000000-0000-4000-8000-000000000707', 'image', true),
  ('a0000000-0000-4000-8000-000000001818', 'a0000000-0000-4000-8000-000000000112', 'gallery_item', 'a0000000-0000-4000-8000-000000000708', 'image', true),
  ('a0000000-0000-4000-8000-000000001819', 'a0000000-0000-4000-8000-000000000109', 'gallery_item', 'a0000000-0000-4000-8000-000000000709', 'image', true),
  ('a0000000-0000-4000-8000-000000001820', 'a0000000-0000-4000-8000-000000000110', 'gallery_item', 'a0000000-0000-4000-8000-000000000710', 'image', true),
  ('a0000000-0000-4000-8000-000000001821', 'a0000000-0000-4000-8000-000000000111', 'gallery_item', 'a0000000-0000-4000-8000-000000000711', 'image', true),
  ('a0000000-0000-4000-8000-000000001822', 'a0000000-0000-4000-8000-000000000113', 'gallery_item', 'a0000000-0000-4000-8000-000000000712', 'image', true),
  -- Experience images (6 references)
  ('a0000000-0000-4000-8000-000000001831', 'a0000000-0000-4000-8000-000000000108', 'experience', 'a0000000-0000-4000-8000-000000000801', 'image', true),
  ('a0000000-0000-4000-8000-000000001832', 'a0000000-0000-4000-8000-000000000109', 'experience', 'a0000000-0000-4000-8000-000000000802', 'image', true),
  ('a0000000-0000-4000-8000-000000001833', 'a0000000-0000-4000-8000-000000000110', 'experience', 'a0000000-0000-4000-8000-000000000803', 'image', true),
  ('a0000000-0000-4000-8000-000000001834', 'a0000000-0000-4000-8000-000000000111', 'experience', 'a0000000-0000-4000-8000-000000000804', 'image', true),
  ('a0000000-0000-4000-8000-000000001835', 'a0000000-0000-4000-8000-000000000112', 'experience', 'a0000000-0000-4000-8000-000000000805', 'image', true),
  ('a0000000-0000-4000-8000-000000001836', 'a0000000-0000-4000-8000-000000000113', 'experience', 'a0000000-0000-4000-8000-000000000806', 'image', true)
on conflict do nothing;
