-- =============================================================================
-- Migration 0014: Phase 3B Supporting CMS Columns, Shared Private Drafts,
--                 Last Super Admin Lockout Protection & Cross-Property Media
--                 Ownership Hardening
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Additive Non-Destructive Columns
-- -----------------------------------------------------------------------------
alter table public.amenities
  add column if not exists is_archived boolean not null default false;

alter table public.gallery_categories
  add column if not exists is_visible boolean not null default true,
  add column if not exists is_archived boolean not null default false;

alter table public.experiences
  add column if not exists short_description text,
  add column if not exists location_label text,
  add column if not exists transport_info text,
  add column if not exists is_featured boolean not null default false;

alter table public.property_experiences
  add column if not exists distance_override text,
  add column if not exists travel_time_override text;

alter table public.reviews
  add column if not exists source_url text,
  add column if not exists review_date date,
  add column if not exists language text not null default 'en' check (language in ('en', 'fr')),
  add column if not exists is_featured boolean not null default false;

alter table public.faqs
  add column if not exists category text,
  add column if not exists language text not null default 'en' check (language in ('en', 'fr')),
  add column if not exists room_category_id uuid references public.room_categories(id) on delete set null;

alter table public.seo_metadata
  add column if not exists draft_og_title text,
  add column if not exists draft_og_description text,
  add column if not exists published_og_title text,
  add column if not exists published_og_description text;

-- Grant ONLY published OG columns to anon (NEVER draft_*)
grant select (published_og_title, published_og_description) on public.seo_metadata to anon;

-- -----------------------------------------------------------------------------
-- 2. Shared Private Editorial Draft Staging Table (ZERO anon access)
-- -----------------------------------------------------------------------------
create table if not exists public.content_drafts (
  entity_type text not null check (
    entity_type in (
      'experience',
      'review',
      'faq',
      'gallery_config',
      'navigation',
      'site_settings',
      'seo_metadata'
    )
  ),
  entity_key text not null,
  property_id uuid references public.properties(id) on delete cascade,
  draft_payload jsonb not null default '{}'::jsonb,
  has_unpublished_changes boolean not null default false,
  revision_version integer not null default 1 check (revision_version >= 1),
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (entity_type, entity_key)
);

create index if not exists idx_content_drafts_property
  on public.content_drafts(property_id)
  where property_id is not null;

create trigger trg_content_drafts_updated_at
  before update on public.content_drafts
  for each row execute function private.set_updated_at();

alter table public.content_drafts enable row level security;

revoke all on public.content_drafts from anon;
grant select, insert, update, delete on public.content_drafts to authenticated;
grant all on public.content_drafts to service_role;

create policy content_drafts_select_editorial
  on public.content_drafts for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

create policy content_drafts_manage_editorial
  on public.content_drafts for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

-- -----------------------------------------------------------------------------
-- 3. Prevent Accidental Removal/Demotion of the Last Active Super Admin
-- -----------------------------------------------------------------------------
create or replace function private.prevent_last_super_admin_lockout()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_other_active_super_count integer;
begin
  if tg_op = 'DELETE' then
    if old.role = 'super_admin' and old.is_active = true then
      select count(*) into v_other_active_super_count
      from public.admin_users
      where role = 'super_admin' and is_active = true and id <> old.id;
      if v_other_active_super_count = 0 then
        raise exception 'Cannot delete the last active Super Admin account.';
      end if;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.role = 'super_admin' and old.is_active = true
       and (new.role <> 'super_admin' or new.is_active = false) then
      select count(*) into v_other_active_super_count
      from public.admin_users
      where role = 'super_admin' and is_active = true and id <> old.id;
      if v_other_active_super_count = 0 then
        raise exception 'Cannot deactivate or demote the last active Super Admin account.';
      end if;
    end if;
    return new;
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_last_super_admin_lockout() from public;

drop trigger if exists trg_admin_users_prevent_last_super_admin on public.admin_users;
create trigger trg_admin_users_prevent_last_super_admin
  before update or delete on public.admin_users
  for each row execute function private.prevent_last_super_admin_lockout();

-- -----------------------------------------------------------------------------
-- 4. Helper for Cross-Property Media Ownership Validation in Publishing RPCs
-- -----------------------------------------------------------------------------
create or replace function private.can_attach_published_media(
  p_media_id uuid,
  p_property_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.media_assets m
    where m.id = p_media_id
      and m.visibility = 'public_published'
      and (
        m.property_id is null
        or m.property_id = p_property_id
        or private.current_admin_role() = 'super_admin'
        or private.has_property_access(m.property_id)
      )
  );
$$;

revoke all on function private.can_attach_published_media(uuid, uuid) from public;
grant execute on function private.can_attach_published_media(uuid, uuid) to authenticated;

-- Tighten public.publish_property media checks using private.can_attach_published_media
create or replace function public.publish_property(p_property_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_prop public.properties%rowtype;
  v_draft public.property_drafts%rowtype;
  v_has_draft boolean := false;
  v_payload jsonb;
  v_old_slug text;
  v_new_slug text;
  v_new_name text;
  v_was_published boolean;
  v_hero_media_id uuid;
  v_og_media_id uuid;
  v_seo_og_media_id uuid;
  v_want_primary boolean;
  v_gallery_item jsonb;
  v_contact_item jsonb;
  v_policy_item jsonb;
  v_amenity_id uuid;
  v_experience_id uuid;
  v_media_id uuid;
  v_seo jsonb;
  v_idx integer;
  v_bad_media_count integer;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;
  if not private.can_publish_content() then
    raise exception 'Insufficient permissions to publish properties.';
  end if;
  if not private.has_property_access(p_property_id) then
    raise exception 'Not authorized to publish this property.';
  end if;
  select private.current_admin_role() into v_role;
  select * into v_prop from public.properties where id = p_property_id for update;
  if not found then raise exception 'Property not found.'; end if;
  v_old_slug := v_prop.slug;
  v_was_published := (v_prop.status = 'published');
  select * into v_draft from public.property_drafts where property_id = p_property_id for update;
  if found then
    v_has_draft := true;
    v_payload := coalesce(v_draft.draft_payload, '{}'::jsonb);
  else
    v_payload := '{}'::jsonb;
  end if;
  if v_has_draft then
    v_new_name := nullif(btrim(coalesce(v_payload->>'name', v_prop.name)), '');
    v_new_slug := lower(nullif(btrim(coalesce(v_payload->>'slug', v_prop.slug)), ''));
    if v_new_name is null then raise exception 'Property name is required before publishing.'; end if;
    if v_new_slug is null or v_new_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then raise exception 'Valid URL slug is required before publishing.'; end if;
    if exists (select 1 from public.properties where slug = v_new_slug and id <> p_property_id) then
      raise exception 'Another property already uses slug "%".', v_new_slug;
    end if;
    v_hero_media_id := case when v_payload ? 'heroMediaId' and nullif(v_payload->>'heroMediaId', '') is not null then (v_payload->>'heroMediaId')::uuid when v_payload ? 'heroMediaId' then null else v_prop.hero_media_id end;
    v_og_media_id := case when v_payload ? 'ogMediaId' and nullif(v_payload->>'ogMediaId', '') is not null then (v_payload->>'ogMediaId')::uuid when v_payload ? 'ogMediaId' then null else v_prop.og_media_id end;
    v_seo := v_payload->'seo';
    v_seo_og_media_id := case when v_seo is not null and jsonb_typeof(v_seo) = 'object' and nullif(v_seo->>'ogMediaId', '') is not null then (v_seo->>'ogMediaId')::uuid else v_og_media_id end;
    if v_hero_media_id is not null and not private.can_attach_published_media(v_hero_media_id, p_property_id) then
      raise exception 'Hero media asset must be published and accessible for this property.';
    end if;
    if v_og_media_id is not null and not private.can_attach_published_media(v_og_media_id, p_property_id) then
      raise exception 'Social sharing media asset must be published and accessible for this property.';
    end if;
    if v_seo_og_media_id is not null and not private.can_attach_published_media(v_seo_og_media_id, p_property_id) then
      raise exception 'SEO sharing media asset must be published and accessible for this property.';
    end if;
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      select count(*) into v_bad_media_count
      from jsonb_array_elements(v_payload->'gallery') as g
      where nullif(g->>'mediaAssetId', '') is not null
        and not private.can_attach_published_media((g->>'mediaAssetId')::uuid, p_property_id);
      if v_bad_media_count > 0 then
        raise exception 'All gallery media assets must be published and accessible for this property.';
      end if;
    end if;
    v_want_primary := v_prop.is_primary;
    if v_payload ? 'isPrimary' and jsonb_typeof(v_payload->'isPrimary') = 'boolean' then
      if (v_payload->>'isPrimary')::boolean <> v_prop.is_primary and v_role = 'super_admin' then
        v_want_primary := (v_payload->>'isPrimary')::boolean;
      end if;
    end if;
    if v_want_primary and not v_prop.is_primary then
      update public.properties set is_primary = false where is_primary = true and id <> p_property_id;
    end if;
    update public.properties set
      slug = v_new_slug,
      name = v_new_name,
      legal_name = case when v_payload ? 'legalName' then nullif(btrim(v_payload->>'legalName'), '') else legal_name end,
      licence_number = case when v_payload ? 'licenceNumber' then nullif(btrim(v_payload->>'licenceNumber'), '') else licence_number end,
      property_classification = case when v_payload ? 'propertyClassification' then nullif(btrim(v_payload->>'propertyClassification'), '') else property_classification end,
      is_primary = v_want_primary,
      timezone = case when v_payload ? 'timezone' and nullif(btrim(v_payload->>'timezone'), '') is not null then btrim(v_payload->>'timezone') else timezone end,
      currency = case when v_payload ? 'currency' and nullif(btrim(v_payload->>'currency'), '') is not null then upper(btrim(v_payload->>'currency')) else currency end,
      default_locale = case when v_payload->>'defaultLocale' in ('en', 'fr') then v_payload->>'defaultLocale' else default_locale end,
      languages = case when v_payload ? 'languages' and jsonb_typeof(v_payload->'languages') = 'array' and jsonb_array_length(v_payload->'languages') > 0 then array(select jsonb_array_elements_text(v_payload->'languages')) else languages end,
      short_description = case when v_payload ? 'shortDescription' then nullif(btrim(v_payload->>'shortDescription'), '') else short_description end,
      full_description = case when v_payload ? 'fullDescription' then nullif(btrim(v_payload->>'fullDescription'), '') else full_description end,
      address_line = case when v_payload ? 'addressLine' then nullif(btrim(v_payload->>'addressLine'), '') else address_line end,
      island = case when v_payload ? 'island' then nullif(btrim(v_payload->>'island'), '') else island end,
      city = case when v_payload ? 'city' then nullif(btrim(v_payload->>'city'), '') else city end,
      region = case when v_payload ? 'region' then nullif(btrim(v_payload->>'region'), '') else region end,
      postal_code = case when v_payload ? 'postalCode' then nullif(btrim(v_payload->>'postalCode'), '') else postal_code end,
      country_code = case when v_payload ? 'countryCode' and nullif(btrim(v_payload->>'countryCode'), '') is not null then upper(btrim(v_payload->>'countryCode')) else country_code end,
      latitude = case when v_payload ? 'latitude' then nullif(v_payload->>'latitude', '')::double precision else latitude end,
      longitude = case when v_payload ? 'longitude' then nullif(v_payload->>'longitude', '')::double precision else longitude end,
      google_maps_url = case when v_payload ? 'googleMapsUrl' then nullif(btrim(v_payload->>'googleMapsUrl'), '') else google_maps_url end,
      google_maps_embed_url = case when v_payload ? 'googleMapsEmbedUrl' then nullif(btrim(v_payload->>'googleMapsEmbedUrl'), '') else google_maps_embed_url end,
      check_in_policy = case when v_payload ? 'checkInPolicy' then nullif(btrim(v_payload->>'checkInPolicy'), '') else check_in_policy end,
      check_out_policy = case when v_payload ? 'checkOutPolicy' then nullif(btrim(v_payload->>'checkOutPolicy'), '') else check_out_policy end,
      hero_media_id = v_hero_media_id,
      og_media_id = v_og_media_id,
      status = 'published',
      published_at = now(),
      archived_at = null
    where id = p_property_id;
    if v_was_published and v_old_slug <> v_new_slug then
      insert into public.slug_redirects (source_path, destination_path, status_code, is_active)
      values ('/properties/' || v_old_slug, '/properties/' || v_new_slug, 301, true), ('/properties/' || v_old_slug || '/rooms', '/properties/' || v_new_slug || '/rooms', 301, true)
      on conflict (source_path) do update set destination_path = excluded.destination_path, status_code = 301, is_active = true;
    end if;
    if v_payload ? 'contacts' and jsonb_typeof(v_payload->'contacts') = 'array' then
      delete from public.property_contacts where property_id = p_property_id;
      v_idx := 0;
      for v_contact_item in select * from jsonb_array_elements(v_payload->'contacts') loop
        if nullif(btrim(coalesce(v_contact_item->>'value', '')), '') is not null and v_contact_item->>'contactType' in ('phone', 'whatsapp', 'email', 'directions', 'emergency') then
          insert into public.property_contacts (property_id, contact_type, label, value, is_public, is_primary, sort_order)
          values (p_property_id, v_contact_item->>'contactType', coalesce(nullif(btrim(v_contact_item->>'label'), ''), initcap(v_contact_item->>'contactType')), btrim(v_contact_item->>'value'), coalesce((v_contact_item->>'isPublic')::boolean, true), coalesce((v_contact_item->>'isPrimary')::boolean, false), coalesce((v_contact_item->>'sortOrder')::integer, v_idx));
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_payload ? 'policies' and jsonb_typeof(v_payload->'policies') = 'array' then
      delete from public.property_policies where property_id = p_property_id;
      v_idx := 0;
      for v_policy_item in select * from jsonb_array_elements(v_payload->'policies') loop
        if nullif(btrim(coalesce(v_policy_item->>'title', '')), '') is not null and nullif(btrim(coalesce(v_policy_item->>'description', '')), '') is not null then
          insert into public.property_policies (property_id, category_key, title, description, icon_key, sort_order, status)
          values (p_property_id, coalesce(nullif(btrim(v_policy_item->>'categoryKey'), ''), 'house_rules'), btrim(v_policy_item->>'title'), btrim(v_policy_item->>'description'), nullif(btrim(v_policy_item->>'iconKey'), ''), coalesce((v_policy_item->>'sortOrder')::integer, v_idx), case when v_policy_item->>'status' = 'archived' then 'archived' else 'published' end);
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_payload ? 'amenityIds' and jsonb_typeof(v_payload->'amenityIds') = 'array' then
      delete from public.property_amenities where property_id = p_property_id;
      v_idx := 0;
      for v_amenity_id in select distinct (val)::uuid from jsonb_array_elements_text(v_payload->'amenityIds') as val where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' loop
        if exists (select 1 from public.amenities where id = v_amenity_id) then
          insert into public.property_amenities (property_id, amenity_id, sort_order) values (p_property_id, v_amenity_id, v_idx) on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_payload ? 'experienceIds' and jsonb_typeof(v_payload->'experienceIds') = 'array' then
      delete from public.property_experiences where property_id = p_property_id;
      v_idx := 0;
      for v_experience_id in select distinct (val)::uuid from jsonb_array_elements_text(v_payload->'experienceIds') as val where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' loop
        if exists (select 1 from public.experiences where id = v_experience_id) then
          insert into public.property_experiences (property_id, experience_id, sort_order) values (p_property_id, v_experience_id, v_idx) on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      delete from public.gallery_items where property_id = p_property_id and room_category_id is null;
      v_idx := 0;
      for v_gallery_item in select * from jsonb_array_elements(v_payload->'gallery') loop
        if nullif(v_gallery_item->>'mediaAssetId', '') is not null then
          v_media_id := (v_gallery_item->>'mediaAssetId')::uuid;
          insert into public.gallery_items (property_id, room_category_id, gallery_category_id, media_asset_id, caption, is_featured, sort_order, status)
          values (p_property_id, null, nullif(v_gallery_item->>'galleryCategoryId', '')::uuid, v_media_id, nullif(btrim(v_gallery_item->>'caption'), ''), coalesce((v_gallery_item->>'isFeatured')::boolean, false), coalesce((v_gallery_item->>'sortOrder')::integer, v_idx), 'published');
          if v_gallery_item ? 'altText' then
            update public.media_assets set alt_text = coalesce(btrim(v_gallery_item->>'altText'), alt_text), caption = case when v_gallery_item ? 'caption' then nullif(btrim(v_gallery_item->>'caption'), '') else caption end where id = v_media_id;
          end if;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_seo is not null and jsonb_typeof(v_seo) = 'object' then
      insert into public.seo_metadata (entity_type, entity_id, locale, draft_title, draft_description, published_title, published_description, canonical_path, og_media_id, noindex, status)
      values ('property', p_property_id, 'en', nullif(btrim(v_seo->>'title'), ''), nullif(btrim(v_seo->>'description'), ''), nullif(btrim(v_seo->>'title'), ''), nullif(btrim(v_seo->>'description'), ''), nullif(btrim(v_seo->>'canonicalPath'), ''), v_seo_og_media_id, coalesce((v_seo->>'noindex')::boolean, false), 'published')
      on conflict (entity_type, entity_id, locale) do update set draft_title = excluded.draft_title, draft_description = excluded.draft_description, published_title = excluded.published_title, published_description = excluded.published_description, canonical_path = excluded.canonical_path, og_media_id = excluded.og_media_id, noindex = excluded.noindex, status = 'published';
    end if;
    update public.property_drafts set has_unpublished_changes = false, revision_version = revision_version + 1, updated_by = v_actor where property_id = p_property_id;
  else
    if v_prop.hero_media_id is not null and not private.can_attach_published_media(v_prop.hero_media_id, p_property_id) then
      raise exception 'Hero media asset must be published and accessible for this property.';
    end if;
    update public.properties set status = 'published', published_at = now(), archived_at = null where id = p_property_id;
    v_new_slug := v_prop.slug;
    v_hero_media_id := v_prop.hero_media_id;
    v_og_media_id := v_prop.og_media_id;
  end if;
  delete from public.media_references where entity_type = 'property' and entity_id = p_property_id;
  if v_hero_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published) values (v_hero_media_id, 'property', p_property_id, 'hero_media_id', true)
    on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
  end if;
  if v_og_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published) values (v_og_media_id, 'property', p_property_id, 'og_media_id', true)
    on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
  end if;
  insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
  select distinct gi.media_asset_id, 'property', p_property_id, 'gallery', true from public.gallery_items gi where gi.property_id = p_property_id and gi.room_category_id is null and gi.status = 'published'
  on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata) values (v_actor, 'property_published', 'property', p_property_id, p_property_id, jsonb_build_object('slug', v_new_slug, 'had_draft', v_has_draft));
  return jsonb_build_object('propertyId', p_property_id, 'slug', v_new_slug, 'status', 'published');
end;
$$;

revoke all on function public.publish_property(uuid) from public, anon;
grant execute on function public.publish_property(uuid) to authenticated;

-- Tighten public.publish_room_category media checks using private.can_attach_published_media
create or replace function public.publish_room_category(p_room_category_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_rc public.room_categories%rowtype;
  v_prop_slug text;
  v_draft public.room_category_drafts%rowtype;
  v_has_draft boolean := false;
  v_payload jsonb;
  v_old_slug text;
  v_new_slug text;
  v_new_name text;
  v_was_published boolean;
  v_max_guests integer;
  v_hero_media_id uuid;
  v_seo jsonb;
  v_seo_og_media_id uuid;
  v_gallery_item jsonb;
  v_amenity_id uuid;
  v_media_id uuid;
  v_idx integer;
  v_bad_media_count integer;
begin
  if v_actor is null or not private.is_active_admin() then raise exception 'Active administrator session required.'; end if;
  if not private.can_publish_content() then raise exception 'Insufficient permissions to publish accommodations.'; end if;
  select * into v_rc from public.room_categories where id = p_room_category_id for update;
  if not found then raise exception 'Accommodation category not found.'; end if;
  if not private.has_property_access(v_rc.property_id) then raise exception 'Not authorized to publish accommodations for this property.'; end if;
  select slug into v_prop_slug from public.properties where id = v_rc.property_id;
  v_old_slug := v_rc.slug;
  v_was_published := (v_rc.status = 'published');
  select * into v_draft from public.room_category_drafts where room_category_id = p_room_category_id for update;
  if found then v_has_draft := true; v_payload := coalesce(v_draft.draft_payload, '{}'::jsonb); else v_payload := '{}'::jsonb; end if;
  if v_has_draft then
    v_new_name := nullif(btrim(coalesce(v_payload->>'name', v_rc.name)), '');
    v_new_slug := lower(nullif(btrim(coalesce(v_payload->>'slug', v_rc.slug)), ''));
    v_max_guests := coalesce(nullif(v_payload->>'maxGuests', '')::integer, v_rc.max_guests);
    if v_new_name is null then raise exception 'Accommodation name is required before publishing.'; end if;
    if v_new_slug is null or v_new_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then raise exception 'Valid URL slug is required before publishing.'; end if;
    if v_max_guests is null or v_max_guests < 1 then raise exception 'Maximum guest capacity must be at least 1.'; end if;
    if exists (select 1 from public.room_categories where property_id = v_rc.property_id and slug = v_new_slug and id <> p_room_category_id) then
      raise exception 'Another accommodation in this property already uses slug "%".', v_new_slug;
    end if;
    v_hero_media_id := case when v_payload ? 'heroMediaId' and nullif(v_payload->>'heroMediaId', '') is not null then (v_payload->>'heroMediaId')::uuid when v_payload ? 'heroMediaId' then null else v_rc.hero_media_id end;
    v_seo := v_payload->'seo';
    v_seo_og_media_id := case when v_seo is not null and jsonb_typeof(v_seo) = 'object' and nullif(v_seo->>'ogMediaId', '') is not null then (v_seo->>'ogMediaId')::uuid else v_hero_media_id end;
    if v_hero_media_id is not null and not private.can_attach_published_media(v_hero_media_id, v_rc.property_id) then
      raise exception 'Room featured image must be published and accessible for this property.';
    end if;
    if v_seo_og_media_id is not null and not private.can_attach_published_media(v_seo_og_media_id, v_rc.property_id) then
      raise exception 'SEO sharing image must be published and accessible for this property.';
    end if;
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      select count(*) into v_bad_media_count
      from jsonb_array_elements(v_payload->'gallery') as g
      where nullif(g->>'mediaAssetId', '') is not null
        and not private.can_attach_published_media((g->>'mediaAssetId')::uuid, v_rc.property_id);
      if v_bad_media_count > 0 then
        raise exception 'All room images must be published and accessible for this property.';
      end if;
    end if;
    update public.room_categories set
      slug = v_new_slug,
      name = v_new_name,
      category_label = case when v_payload ? 'categoryLabel' then nullif(btrim(v_payload->>'categoryLabel'), '') else category_label end,
      max_guests = v_max_guests,
      max_adults = case when v_payload ? 'maxAdults' then nullif(v_payload->>'maxAdults', '')::integer else max_adults end,
      max_children = case when v_payload ? 'maxChildren' then nullif(v_payload->>'maxChildren', '')::integer else max_children end,
      bedroom_count = case when v_payload ? 'bedroomCount' then nullif(v_payload->>'bedroomCount', '')::integer else bedroom_count end,
      bathroom_count = case when v_payload ? 'bathroomCount' then nullif(v_payload->>'bathroomCount', '')::numeric(3, 1) else bathroom_count end,
      bed_configuration = case when v_payload ? 'bedConfiguration' then nullif(btrim(v_payload->>'bedConfiguration'), '') else bed_configuration end,
      size_sqm = case when v_payload ? 'sizeSqm' then nullif(v_payload->>'sizeSqm', '')::numeric(6, 2) else size_sqm end,
      short_description = case when v_payload ? 'shortDescription' then nullif(btrim(v_payload->>'shortDescription'), '') else short_description end,
      full_description = case when v_payload ? 'fullDescription' then nullif(btrim(v_payload->>'fullDescription'), '') else full_description end,
      sort_order = case when v_payload ? 'sortOrder' and nullif(v_payload->>'sortOrder', '') is not null then (v_payload->>'sortOrder')::integer else sort_order end,
      hero_media_id = v_hero_media_id,
      status = 'published',
      published_at = now(),
      archived_at = null
    where id = p_room_category_id;
    if v_was_published and v_old_slug <> v_new_slug and v_prop_slug is not null then
      insert into public.slug_redirects (source_path, destination_path, status_code, is_active)
      values ('/properties/' || v_prop_slug || '/rooms/' || v_old_slug, '/properties/' || v_prop_slug || '/rooms/' || v_new_slug, 301, true)
      on conflict (source_path) do update set destination_path = excluded.destination_path, status_code = 301, is_active = true;
    end if;
    if v_payload ? 'amenityIds' and jsonb_typeof(v_payload->'amenityIds') = 'array' then
      delete from public.room_category_amenities where room_category_id = p_room_category_id;
      v_idx := 0;
      for v_amenity_id in select distinct (val)::uuid from jsonb_array_elements_text(v_payload->'amenityIds') as val where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' loop
        if exists (select 1 from public.amenities where id = v_amenity_id) then
          insert into public.room_category_amenities (room_category_id, amenity_id, sort_order) values (p_room_category_id, v_amenity_id, v_idx) on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      delete from public.gallery_items where room_category_id = p_room_category_id;
      v_idx := 0;
      for v_gallery_item in select * from jsonb_array_elements(v_payload->'gallery') loop
        if nullif(v_gallery_item->>'mediaAssetId', '') is not null then
          v_media_id := (v_gallery_item->>'mediaAssetId')::uuid;
          insert into public.gallery_items (property_id, room_category_id, gallery_category_id, media_asset_id, caption, is_featured, sort_order, status)
          values (v_rc.property_id, p_room_category_id, nullif(v_gallery_item->>'galleryCategoryId', '')::uuid, v_media_id, nullif(btrim(v_gallery_item->>'caption'), ''), coalesce((v_gallery_item->>'isFeatured')::boolean, false), coalesce((v_gallery_item->>'sortOrder')::integer, v_idx), 'published');
          if v_gallery_item ? 'altText' then
            update public.media_assets set alt_text = coalesce(btrim(v_gallery_item->>'altText'), alt_text), caption = case when v_gallery_item ? 'caption' then nullif(btrim(v_gallery_item->>'caption'), '') else caption end where id = v_media_id;
          end if;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;
    if v_seo is not null and jsonb_typeof(v_seo) = 'object' then
      insert into public.seo_metadata (entity_type, entity_id, locale, draft_title, draft_description, published_title, published_description, canonical_path, og_media_id, noindex, status)
      values ('room_category', p_room_category_id, 'en', nullif(btrim(v_seo->>'title'), ''), nullif(btrim(v_seo->>'description'), ''), nullif(btrim(v_seo->>'title'), ''), nullif(btrim(v_seo->>'description'), ''), nullif(btrim(v_seo->>'canonicalPath'), ''), v_seo_og_media_id, coalesce((v_seo->>'noindex')::boolean, false), 'published')
      on conflict (entity_type, entity_id, locale) do update set draft_title = excluded.draft_title, draft_description = excluded.draft_description, published_title = excluded.published_title, published_description = excluded.published_description, canonical_path = excluded.canonical_path, og_media_id = excluded.og_media_id, noindex = excluded.noindex, status = 'published';
    end if;
    update public.room_category_drafts set has_unpublished_changes = false, revision_version = revision_version + 1, updated_by = v_actor where room_category_id = p_room_category_id;
  else
    if v_rc.hero_media_id is not null and not private.can_attach_published_media(v_rc.hero_media_id, v_rc.property_id) then
      raise exception 'Room featured image must be published and accessible for this property.';
    end if;
    update public.room_categories set status = 'published', published_at = now(), archived_at = null where id = p_room_category_id;
    v_new_slug := v_rc.slug;
    v_hero_media_id := v_rc.hero_media_id;
  end if;
  delete from public.media_references where entity_type = 'room_category' and entity_id = p_room_category_id;
  if v_hero_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published) values (v_hero_media_id, 'room_category', p_room_category_id, 'hero_media_id', true)
    on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
  end if;
  insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
  select distinct gi.media_asset_id, 'room_category', p_room_category_id, 'gallery', true from public.gallery_items gi where gi.room_category_id = p_room_category_id and gi.status = 'published'
  on conflict (media_asset_id, entity_type, entity_id, field_name) do update set is_published = true;
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata) values (v_actor, 'room_published', 'room_category', p_room_category_id, v_rc.property_id, jsonb_build_object('slug', v_new_slug, 'had_draft', v_has_draft));
  return jsonb_build_object('roomCategoryId', p_room_category_id, 'propertyId', v_rc.property_id, 'slug', v_new_slug, 'status', 'published');
end;
$$;

revoke all on function public.publish_room_category(uuid) from public, anon;
grant execute on function public.publish_room_category(uuid) to authenticated;
