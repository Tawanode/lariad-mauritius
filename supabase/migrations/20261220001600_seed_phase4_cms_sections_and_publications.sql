-- =============================================================================
-- Migration 0016: Idempotent Phase 4 Initial CMS Sections, Publications &
--                 Dynamic Property / Accommodation Templates
--
-- Non-destructive: inserts sections/snapshots ONLY when a page has none yet,
-- preserving any future client edits on repeated execution.
-- =============================================================================

-- 1. Mark the 7 existing built-in public pages as protected system pages
update public.cms_pages
set is_system_page = true
where slug in ('home', 'properties', 'rooms', 'experiences', 'gallery', 'about', 'contact');

-- 2. Add the 3 global dynamic templates (idempotent)
insert into public.cms_pages (id, slug, page_type, title, status, is_system_page, published_at)
values
  ('a0000000-0000-4000-8000-000000001408', 'template-property-detail', 'property_detail_template', 'Property Detail Template (Global)', 'published', true, now()),
  ('a0000000-0000-4000-8000-000000001409', 'template-property-rooms', 'property_rooms_template', 'Property Rooms Listing Template (Global)', 'published', true, now()),
  ('a0000000-0000-4000-8000-000000001410', 'template-room-detail', 'room_detail_template', 'Room Detail Template (Global)', 'published', true, now())
on conflict (slug) do update set
  is_system_page = true;

-- 3. Helper block to seed sections ONLY for pages with zero existing sections
do $$
declare
  v_page_id uuid;
  v_snapshot jsonb;
  v_media_id uuid;
begin
  -- ===========================================================================
  -- HOME PAGE (10 sections)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001401';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000101', v_page_id, 'hero_full', 'homepage', 0, true, '{
        "tone": "forest",
        "eyebrow": "",
        "heading": "Your Peaceful Escape in Tahiti",
        "subheading": "",
        "mediaAssetId": "a0000000-0000-4000-8000-000000000101",
        "imageAlt": "L''Escale Vanille boutique retreat in Fa''a''ā, Tahiti",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "Explore Our Rooms", "href": "/rooms", "variant": "outline-light" }
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000102', v_page_id, 'amenities_strip', 'default', 1, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "useCollection": false,
        "items": [
          { "id": "hl-1", "icon": "Plane", "label": "500 m from Airport" },
          { "id": "hl-2", "icon": "UtensilsCrossed", "label": "Self-Catering Kitchenettes" },
          { "id": "hl-3", "icon": "Bath", "label": "Private Bathrooms" },
          { "id": "hl-4", "icon": "Wind", "label": "Air Conditioning" },
          { "id": "hl-5", "icon": "Wifi", "label": "Free High-Speed Wi-Fi" },
          { "id": "hl-6", "icon": "Car", "label": "Free On-Site Parking" }
        ]
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000103', v_page_id, 'editorial_split', 'default', 2, true, '{
        "tone": "ivory",
        "spacing": "default",
        "imagePosition": "right",
        "aspectRatio": "4:5",
        "eyebrow": "FA''A''Ā, TAHITI",
        "heading": "Your Home Away from Home in Tahiti",
        "body": [
          "Tucked along a quiet residential lane in Fa''a''ā, Tahiti, L''Escale Vanille offers self-catering accommodation just 500 metres from Tahiti-Faa''a International Airport. Hosted by Francky and Tevahine, our welcoming holiday apartments pair calm island surroundings with effortless convenience for overnight transit passengers and longer Tahiti stays alike.",
          "Each air-conditioned apartment features a private bathroom, a practical kitchenette for simple meals, free Wi-Fi, and access to our peaceful tropical garden and private on-site parking."
        ],
        "mediaAssetId": "a0000000-0000-4000-8000-000000000106",
        "imageAlt": "Covered outdoor walkway and tropical greenery at L''Escale Vanille in Fa''a''ā, Tahiti",
        "primaryCta": { "label": "Discover L''Escale Vanille", "href": "/about", "variant": "outline-dark" }
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000104', v_page_id, 'room_showcase', 'alternating', 3, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "ACCOMMODATION",
        "heading": "Self-Catering Apartments in Fa''a''ā, Tahiti",
        "subheading": "Choose between our bright studio apartment for solo travellers and couples, or our spacious one-bedroom layout designed for families and small groups.",
        "primaryCta": { "label": "View All Accommodation", "href": "/rooms", "variant": "outline-dark" },
        "secondaryCta": { "label": "Our Properties", "href": "/properties", "variant": "outline-dark" },
        "maxItems": 4
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000105', v_page_id, 'highlights_grid', 'photo_cards', 4, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "COMFORT & CONVENIENCE",
        "heading": "Why Stay at L''Escale Vanille?",
        "subheading": "Thoughtfully designed stays in Fa''a''ā combining immediate airport access, tranquil garden surroundings, and the independence of self-catering apartments.",
        "items": [
          {
            "id": "adv-1",
            "title": "Convenient Airport Location",
            "description": "Set just 500 metres from Tahiti-Faa''a International Airport, our accommodation in Fa''a''ā lets you step off your flight and settle in within minutes—ideal for late arrivals and early island departures.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000108",
            "linkLabel": "Plan Your Arrival",
            "linkHref": "/experiences"
          },
          {
            "id": "adv-2",
            "title": "Peaceful Island Setting",
            "description": "Tucked on a calm residential street away from busy road noise, L''Escale Vanille surrounds guests with lush tropical greenery, shaded garden seating, and attentive care from hosts Francky and Tevahine.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000107",
            "linkLabel": "About L''Escale Vanille",
            "linkHref": "/about"
          },
          {
            "id": "adv-3",
            "title": "Comfortable Self-Catering Accommodation",
            "description": "Every air-conditioned apartment includes a private bathroom, free high-speed Wi-Fi, and a practical kitchenette so you can prepare fresh market produce and enjoy independent holiday living at your own pace.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000105",
            "linkLabel": "Explore Our Apartments",
            "linkHref": "/rooms"
          }
        ]
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000106', v_page_id, 'experiences_grid', 'homepage_arrival', 5, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "AROUND FA''A''Ā & PAPEETE",
        "heading": "Stay Near Tahiti Airport & Explore Papeete",
        "subheading": "Located in a quiet residential neighbourhood of Fa''a''ā just 500 metres from Tahiti-Faa''a International Airport, L''Escale Vanille makes overnight transit stays effortless while keeping Papeete''s waterfront and markets within a short drive.",
        "maxItems": 3,
        "showArrivalBox": true,
        "primaryCta": { "label": "Explore Island Experiences", "href": "/experiences", "variant": "outline-dark" }
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000107', v_page_id, 'gallery_preview', 'editorial_five', 6, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "GALLERY",
        "heading": "A Glimpse of L''Escale Vanille",
        "subheading": "Explore our sunlit apartments, private bathrooms, garden seating, and everyday surroundings in Fa''a''ā.",
        "primaryCta": { "label": "View Full Gallery", "href": "/gallery", "variant": "outline-dark" },
        "maxItems": 5
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000108', v_page_id, 'reviews_grid', 'three_col', 7, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "GUEST FEEDBACK",
        "heading": "What Our Guests Say",
        "subheading": "Superb location & warm hospitality reported by guests.",
        "maxItems": 3
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000109', v_page_id, 'faq_accordion', 'default', 8, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "PRACTICAL DETAILS",
        "heading": "Frequently Asked Questions",
        "subheading": "Essential information to help you plan your arrival and stay in Fa''a''ā, Tahiti.",
        "faqScope": "home"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000110', v_page_id, 'cta_band', 'forest', 9, true, '{
        "tone": "forest",
        "spacing": "default",
        "heading": "Your Tahitian Escape Awaits",
        "subheading": "Choose your self-catering apartment in Fa''a''ā and plan a restful stay just 500 metres from Tahiti-Faa''a International Airport.",
        "primaryCta": { "label": "Enquire About Your Stay", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "Contact Our Property", "href": "/contact", "variant": "outline-light" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- OUR PROPERTIES PAGE (3 sections)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001402';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000201', v_page_id, 'hero_minimal', 'breadcrumb_center', 0, true, '{
        "tone": "ivory",
        "eyebrow": "FRENCH POLYNESIA",
        "heading": "Our Island Properties in French Polynesia",
        "subheading": "Discover our published self-catering stays, each offering comfortable independent accommodation and direct local support.",
        "breadcrumbLabel": "Our Properties"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000202', v_page_id, 'property_grid', 'adaptive', 1, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "heading": "",
        "subheading": "",
        "sortBy": "primary_first"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000203', v_page_id, 'cta_band', 'forest', 2, true, '{
        "tone": "forest",
        "spacing": "compact",
        "heading": "Need Help Choosing Your Stay?",
        "subheading": "Contact our team directly for availability, airport proximity details, and recommendations for Tahiti.",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "Explore Apartments", "href": "/rooms", "variant": "outline-light" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- ROOMS PAGE (6 sections)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001403';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000301', v_page_id, 'hero_full', 'inner_page', 0, true, '{
        "tone": "forest",
        "eyebrow": "ACCOMMODATION · FA''A''Ā, TAHITI",
        "heading": "Self-Catering Apartments in Tahiti",
        "subheading": "Comfortable independent stays, just 500 metres from Tahiti-Faa''a Airport.",
        "mediaAssetId": "a0000000-0000-4000-8000-000000000102",
        "imageAlt": "Self-Catering Studio Apartment at L''Escale Vanille in Fa''a''ā, Tahiti",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "View Apartments", "href": "#apartments", "variant": "outline-light" }
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000302', v_page_id, 'room_listing', 'detailed', 1, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "OUR APARTMENTS",
        "heading": "Choose Your Apartment",
        "subheading": "Bright, air-conditioned self-catering stays featuring private bathrooms, kitchenettes, free Wi-Fi, and access to the tropical garden."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000303', v_page_id, 'amenities_grid', 'grouped', 2, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "SHARED & PRIVATE",
        "heading": "Facilities & Amenities",
        "subheading": "Practical essentials for effortless transit stops and relaxed extended stays in Tahiti.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000304', v_page_id, 'policies_grid', 'three_col', 3, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "GOOD TO KNOW",
        "heading": "Stay Information & Policies",
        "subheading": "Key practical details for arrival, parking, house rules, and direct enquiries.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000305', v_page_id, 'faq_accordion', 'default', 4, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "QUESTIONS",
        "heading": "Accommodation FAQs",
        "subheading": "Common questions about our apartments, amenities, and arrival arrangements.",
        "faqScope": "rooms"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000306', v_page_id, 'cta_band', 'forest', 5, true, '{
        "tone": "forest",
        "spacing": "default",
        "heading": "Ready to Enquire About Your Dates?",
        "subheading": "Message L''Escale Vanille directly for apartment availability and flexible arrival coordination.",
        "primaryCta": { "label": "Enquire via WhatsApp", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "Explore Tahiti", "href": "/experiences", "variant": "outline-light" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- EXPERIENCES PAGE (6 sections)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001404';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000401', v_page_id, 'hero_minimal', 'split_photo', 0, true, '{
        "tone": "ivory",
        "eyebrow": "TAHITI EXPERIENCES & ACCESS",
        "heading": "At the Gateway to Tahiti",
        "subheading": "L''Escale Vanille sits in a quiet residential street of Fa''a''ā—just 500 metres from Tahiti-Faa''a International Airport—so Papeete''s shops, markets, and island sights are all a short drive away.",
        "mediaAssetId": "a0000000-0000-4000-8000-000000000112",
        "imageAlt": "Historic lighthouse overlooking the black-sand beach and bay at Point Venus in Mahina, Tahiti",
        "breadcrumbLabel": "Island Experiences"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000402', v_page_id, 'experiences_grid', 'full_guide', 1, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "NEARBY ATTRACTIONS & ACCESS",
        "heading": "Explore Tahiti From Our Doorstep",
        "subheading": "Independent destination recommendations near Fa''a''ā and Papeete with verified approximate distances.",
        "maxItems": 12,
        "showArrivalBox": false
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000403', v_page_id, 'featured_content', 'editorial_rows', 2, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "DISCOVER TAHITI",
        "heading": "Coastline, Culture & Island Nature",
        "subheading": "Three ways to explore French Polynesia''s main island at your own pace.",
        "items": [
          {
            "id": "fe-1",
            "title": "Beaches & Coastline",
            "description": "From the calm west-coast waters around Fa''a''ā to the black-sand shore at Point Venus in Mahina, Tahiti''s coastline invites relaxed shoreline walks, coastal views, and unhurried sunsets.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000112",
            "linkLabel": "View nearby map",
            "linkHref": "#location-map"
          },
          {
            "id": "fe-2",
            "title": "Culture & Local Life",
            "description": "Wander the colourful stalls of Marché de Papeete for woven pandanus, vanilla pods, and black pearls, then pause along the harbourside waterfront to experience everyday Polynesian life.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000110",
            "linkLabel": "Explore attractions",
            "linkHref": "/experiences"
          },
          {
            "id": "fe-3",
            "title": "Nature & Adventure",
            "description": "Beyond the shoreline, Tahiti''s volcanic interior opens into emerald ridges and cascading valleys such as Fautaua Waterfall. Always verify local trail conditions and weather before setting out.",
            "mediaAssetId": "a0000000-0000-4000-8000-000000000113",
            "linkLabel": "Plan your stay",
            "linkHref": "/contact#enquiry-form"
          }
        ]
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000404', v_page_id, 'location_map', 'default', 3, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "LOCATION & TRANSIT",
        "heading": "Getting Around from Fa''a''ā",
        "subheading": "Step off your flight 500 metres away, with free private on-site parking and easy road access toward Papeete and coastal routes."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000405', v_page_id, 'faq_accordion', 'default', 4, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "TRAVEL QUESTIONS",
        "heading": "Planning Your Visit to Tahiti",
        "subheading": "Practical answers on airport transfers, transport, and local exploration.",
        "faqScope": "experiences"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000406', v_page_id, 'cta_band', 'forest', 5, true, '{
        "tone": "forest",
        "spacing": "default",
        "heading": "Make L''Escale Vanille Your Base in Tahiti",
        "subheading": "Relax in quiet self-catering apartments with effortless access to the airport and Papeete.",
        "primaryCta": { "label": "Explore Our Apartments", "href": "/rooms", "variant": "vanilla" },
        "secondaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "outline-light" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- GALLERY PAGE (3 sections — strictly minimal text-only intro!)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001405';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000501', v_page_id, 'hero_minimal', 'breadcrumb_center', 0, true, '{
        "tone": "ivory",
        "eyebrow": "FA''A''Ā, TAHITI",
        "heading": "A Glimpse of L''Escale Vanille",
        "subheading": "Discover our self-catering apartments, peaceful surroundings and the beauty of Tahiti through our carefully curated photo collection.",
        "breadcrumbLabel": "Gallery"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000502', v_page_id, 'gallery_filterable', 'default', 1, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "showCategoryFilters": true,
        "showPropertyFilter": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000503', v_page_id, 'cta_band', 'ivory', 2, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "heading": "Picture Yourself Here",
        "subheading": "Explore our apartments and find your ideal stay in Tahiti.",
        "primaryCta": { "label": "Explore Our Apartments", "href": "/rooms", "variant": "primary" },
        "secondaryCta": { "label": "Enquire About Your Stay", "href": "/contact#enquiry-form", "variant": "outline-dark" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- ABOUT PAGE (7 sections — NO hosts section per guidelines)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001406';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000601', v_page_id, 'hero_minimal', 'breadcrumb_center', 0, true, '{
        "tone": "ivory",
        "eyebrow": "ABOUT THE PROPERTY",
        "heading": "Welcome to L''Escale Vanille",
        "subheading": "Quiet, independent self-catering apartments in Fa''a''ā, Tahiti—just 500 metres from Tahiti-Faa''a International Airport.",
        "breadcrumbLabel": "About"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000602', v_page_id, 'editorial_split', 'default', 1, true, '{
        "tone": "ivory",
        "spacing": "default",
        "imagePosition": "left",
        "aspectRatio": "4:5",
        "eyebrow": "OUR SETTING & PHILOSOPHY",
        "heading": "Your Peaceful Stay Near Tahiti-Faa''a Airport",
        "body": [
          "Located in a calm residential neighbourhood of Fa''a''ā, L''Escale Vanille offers self-catering holiday apartments designed for travellers seeking comfort, privacy, and seamless airport access.",
          "With air conditioning, private bathrooms, practical kitchenettes, free high-speed Wi-Fi, and shaded garden spaces, our property provides a restful base for overnight stops and longer Tahiti stays."
        ],
        "mediaAssetId": "a0000000-0000-4000-8000-000000000101",
        "imageAlt": "Tropical exterior and garden setting of L''Escale Vanille in Fa''a''ā, Tahiti",
        "primaryCta": { "label": "Explore Our Apartments", "href": "/rooms", "variant": "outline-dark" }
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000603', v_page_id, 'highlights_grid', 'icon_cards', 2, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "WHY GUESTS CHOOSE US",
        "heading": "Simple Comforts That Matter",
        "subheading": "Calm island surroundings paired with practical everyday amenities.",
        "items": [
          { "id": "ab-1", "icon": "Plane", "title": "Convenient Location", "description": "500 metres (about a 7-minute walk) from Tahiti-Faa''a International Airport, with straightforward access to Papeete''s waterfront, markets, and coastal routes." },
          { "id": "ab-2", "icon": "Trees", "title": "Peaceful Surroundings", "description": "Set along a calm residential street with a tropical garden, shaded outdoor seating, and covered walkways where guests can unwind between journeys." },
          { "id": "ab-3", "icon": "UtensilsCrossed", "title": "Independent Stays", "description": "Self-catering holiday apartments with private kitchenettes, private bathrooms, air conditioning, and free Wi-Fi on your own schedule." }
        ]
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000604', v_page_id, 'amenities_grid', 'compact_grid', 3, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "FACILITIES & CARE",
        "heading": "Verified Property Facilities",
        "subheading": "Private in-apartment essentials and shared grounds available to guests.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000605', v_page_id, 'gallery_preview', 'editorial_five', 4, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "PHOTO PREVIEW",
        "heading": "Spaces Around L''Escale Vanille",
        "subheading": "A quick look at our walkways, kitchenettes, bathrooms, and tropical garden.",
        "primaryCta": { "label": "View Full Gallery", "href": "/gallery", "variant": "outline-dark" },
        "maxItems": 3
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000606', v_page_id, 'location_map', 'default', 5, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "VERIFIED LOCATION",
        "heading": "Our Location in Fa''a''ā, Tahiti",
        "subheading": "2 Aroa Aline, 98702 Fa''a''ā, Tahiti, French Polynesia — just 500 metres from the international terminal."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000607', v_page_id, 'cta_band', 'forest', 6, true, '{
        "tone": "forest",
        "spacing": "default",
        "heading": "Plan Your Stay in Tahiti",
        "subheading": "Reach out directly for availability, arrival coordination, or apartment recommendations.",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" },
        "secondaryCta": { "label": "View Apartments", "href": "/rooms", "variant": "outline-light" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- CONTACT PAGE (6 sections)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001407';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000701', v_page_id, 'hero_minimal', 'breadcrumb_center', 0, true, '{
        "tone": "ivory",
        "eyebrow": "WE''RE HERE TO HELP",
        "heading": "Contact & Reservations",
        "subheading": "Get in touch with L''Escale Vanille in Fa''a''ā, Tahiti for accommodation enquiries, reservations, and arrival information.",
        "breadcrumbLabel": "Contact & Reservations"
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000702', v_page_id, 'contact_info', 'three_col', 1, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "eyebrow": "DIRECT CHANNELS",
        "heading": "Speak With Us Directly",
        "subheading": "Use WhatsApp or telephone for the fastest response in English or French."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000703', v_page_id, 'contact_enquiry_form', 'default', 2, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "ACCOMMODATION ENQUIRY",
        "heading": "Enquire About Your Stay",
        "subheading": "Prepare a pre-filled WhatsApp enquiry with your preferred apartment and dates."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000704', v_page_id, 'policies_grid', 'three_col', 3, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "PROPERTY POLICIES",
        "heading": "Check-in, Rules & Practical Info",
        "subheading": "Important guidelines to ensure a peaceful stay for every guest.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000705', v_page_id, 'location_map', 'default', 4, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "DIRECTIONS",
        "heading": "Find L''Escale Vanille",
        "subheading": "2 Aroa Aline, 98702 Fa''a''ā, Tahiti, French Polynesia."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000706', v_page_id, 'faq_accordion', 'default', 5, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "FAQ",
        "heading": "Frequently Asked Questions",
        "subheading": "Quick answers about enquiries, check-in flexibility, parking, and policies.",
        "faqScope": "contact"
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- DYNAMIC GLOBAL TEMPLATES (Property Detail, Property Rooms, Room Detail)
  -- ===========================================================================
  v_page_id := 'a0000000-0000-4000-8000-000000001408';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000801', v_page_id, 'property_showcase', 'detail_header', 0, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "eyebrow": "PROPERTY OVERVIEW",
        "heading": "",
        "subheading": ""
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000802', v_page_id, 'room_listing', 'property_scoped', 1, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "ACCOMMODATIONS",
        "heading": "Apartments at This Property",
        "subheading": "Explore published accommodation categories available at this location."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000803', v_page_id, 'amenities_grid', 'compact_grid', 2, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "AMENITIES",
        "heading": "Included Facilities",
        "subheading": "Verified amenities published for this property.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000804', v_page_id, 'policies_grid', 'three_col', 3, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "POLICIES",
        "heading": "House Rules & Stay Policies",
        "subheading": "Key check-in, check-out, and arrival details.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000805', v_page_id, 'location_map', 'default', 4, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "LOCATION",
        "heading": "Location & Directions",
        "subheading": "Find us on the map or open turn-by-turn directions."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000806', v_page_id, 'cta_band', 'forest', 5, true, '{
        "tone": "forest",
        "spacing": "compact",
        "heading": "Questions About This Property?",
        "subheading": "Send a direct enquiry to confirm dates, rates, and arrival details.",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" }
      }'::jsonb);
  end if;

  v_page_id := 'a0000000-0000-4000-8000-000000001409';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000000901', v_page_id, 'hero_minimal', 'breadcrumb_left', 0, true, '{
        "tone": "ivory",
        "eyebrow": "PROPERTY ACCOMMODATIONS",
        "heading": "Accommodations",
        "subheading": "Browse available room categories and self-catering apartments for this property."
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000902', v_page_id, 'room_listing', 'property_scoped', 1, true, '{
        "tone": "white",
        "spacing": "default",
        "heading": "",
        "subheading": ""
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000000903', v_page_id, 'cta_band', 'forest', 2, true, '{
        "tone": "forest",
        "spacing": "compact",
        "heading": "Ready to Plan Your Stay?",
        "subheading": "Contact us directly for availability and tailored arrival support.",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" }
      }'::jsonb);
  end if;

  v_page_id := 'a0000000-0000-4000-8000-000000001410';
  if not exists (select 1 from public.cms_sections where page_id = v_page_id) then
    insert into public.cms_sections (id, page_id, section_type, variant, sort_order, is_visible, draft_content)
    values
      ('b0000000-0000-4000-8000-000000001001', v_page_id, 'room_showcase', 'detail_header', 0, true, '{
        "tone": "ivory",
        "spacing": "compact",
        "eyebrow": "APARTMENT DETAILS",
        "heading": "",
        "subheading": ""
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000001002', v_page_id, 'amenities_grid', 'compact_grid', 1, true, '{
        "tone": "white",
        "spacing": "default",
        "eyebrow": "IN-ROOM FEATURES",
        "heading": "Included Amenities",
        "subheading": "Everything prepared for a restful independent stay.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000001003', v_page_id, 'policies_grid', 'three_col', 2, true, '{
        "tone": "ivory",
        "spacing": "default",
        "eyebrow": "STAY POLICIES",
        "heading": "Good to Know",
        "subheading": "Key property guidelines for your stay.",
        "useCollection": true
      }'::jsonb),
      ('b0000000-0000-4000-8000-000000001004', v_page_id, 'cta_band', 'forest', 3, true, '{
        "tone": "forest",
        "spacing": "compact",
        "heading": "Enquire About This Apartment",
        "subheading": "Share your preferred dates via WhatsApp for a prompt direct reply.",
        "primaryCta": { "label": "Enquire Now", "href": "/contact#enquiry-form", "variant": "vanilla" }
      }'::jsonb);
  end if;

  -- ===========================================================================
  -- 4. Publish initial v1 snapshot & revision ONLY when no publication exists
  -- ===========================================================================
  for v_page_id in
    select id from public.cms_pages
    where id in (
      'a0000000-0000-4000-8000-000000001401',
      'a0000000-0000-4000-8000-000000001402',
      'a0000000-0000-4000-8000-000000001403',
      'a0000000-0000-4000-8000-000000001404',
      'a0000000-0000-4000-8000-000000001405',
      'a0000000-0000-4000-8000-000000001406',
      'a0000000-0000-4000-8000-000000001407',
      'a0000000-0000-4000-8000-000000001408',
      'a0000000-0000-4000-8000-000000001409',
      'a0000000-0000-4000-8000-000000001410'
    )
  loop
    if not exists (
      select 1 from public.cms_publications where page_id = v_page_id and locale = 'en'
    ) then
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', s.id,
            'section_type', s.section_type,
            'variant', s.variant,
            'sort_order', s.sort_order,
            'is_visible', s.is_visible,
            'content', s.draft_content
          )
          order by s.sort_order asc, s.created_at asc
        ),
        '[]'::jsonb
      )
      into v_snapshot
      from public.cms_sections s
      where s.page_id = v_page_id
        and s.is_deleted_draft = false
        and s.is_visible = true;

      insert into public.cms_revisions (page_id, locale, version_number, snapshot, change_summary, status)
      values (v_page_id, 'en', 1, v_snapshot, 'Initial Phase 4 migration snapshot', 'published')
      on conflict (page_id, locale, version_number) do nothing;

      insert into public.cms_publications (page_id, locale, version_number, snapshot, published_at)
      values (v_page_id, 'en', 1, v_snapshot, now())
      on conflict (page_id, locale) do nothing;

      for v_media_id in
        select distinct private.extract_media_ids_from_jsonb(s.draft_content)
        from public.cms_sections s
        where s.page_id = v_page_id and s.is_deleted_draft = false and s.is_visible = true
      loop
        if v_media_id is not null and exists (select 1 from public.media_assets where id = v_media_id) then
          insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
          values (v_media_id, 'cms_page', v_page_id, 'section_content', true)
          on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
        end if;
      end loop;
    end if;
  end loop;
end $$;
