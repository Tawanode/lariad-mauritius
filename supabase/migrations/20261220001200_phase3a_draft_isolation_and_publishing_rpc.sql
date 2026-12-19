-- =============================================================================
-- Migration 0012: Phase 3A Draft Isolation, Additive Columns, Single-Primary
--                 Constraint, Property-Scoped Audit Reads & Transactional
--                 Publishing / Lifecycle RPCs
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Additive Columns on Existing Tables
-- -----------------------------------------------------------------------------
alter table public.properties
  add column if not exists island text,
  add column if not exists property_classification text;

grant select (island, property_classification) on public.properties to anon;

alter table public.room_categories
  add column if not exists category_label text,
  add column if not exists bedroom_count integer check (bedroom_count is null or bedroom_count >= 0),
  add column if not exists bathroom_count numeric(3, 1) check (bathroom_count is null or bathroom_count >= 0);

alter table public.bookable_units
  add column if not exists internal_notes text;

-- Enforce at most one primary property across the portfolio
create unique index if not exists uq_properties_single_primary
  on public.properties(is_primary)
  where is_primary = true;

-- -----------------------------------------------------------------------------
-- 2. Private Draft Staging Tables (ZERO anon access)
--    Allows editing already-published properties & rooms without altering
--    live public rows until an authorized administrator publishes.
-- -----------------------------------------------------------------------------
create table if not exists public.property_drafts (
  property_id uuid primary key references public.properties(id) on delete cascade,
  draft_payload jsonb not null default '{}'::jsonb,
  has_unpublished_changes boolean not null default false,
  revision_version integer not null default 1 check (revision_version >= 1),
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_property_drafts_updated_at
  before update on public.property_drafts
  for each row execute function private.set_updated_at();

create table if not exists public.room_category_drafts (
  room_category_id uuid primary key,
  property_id uuid not null,
  draft_payload jsonb not null default '{}'::jsonb,
  has_unpublished_changes boolean not null default false,
  revision_version integer not null default 1 check (revision_version >= 1),
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (room_category_id, property_id)
    references public.room_categories(id, property_id) on delete cascade
);

create index if not exists idx_room_category_drafts_property
  on public.room_category_drafts(property_id);

create trigger trg_room_category_drafts_updated_at
  before update on public.room_category_drafts
  for each row execute function private.set_updated_at();

alter table public.property_drafts enable row level security;
alter table public.room_category_drafts enable row level security;

-- Zero anon privileges; explicit authenticated grants gated by RLS
revoke all on public.property_drafts from anon;
revoke all on public.room_category_drafts from anon;

grant select, insert, update, delete on
  public.property_drafts,
  public.room_category_drafts
to authenticated;

grant all on public.property_drafts to service_role;
grant all on public.room_category_drafts to service_role;

create policy property_drafts_select_editorial
  on public.property_drafts for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

create policy property_drafts_manage_editorial
  on public.property_drafts for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

create policy room_category_drafts_select_editorial
  on public.room_category_drafts for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

create policy room_category_drafts_manage_editorial
  on public.room_category_drafts for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

-- -----------------------------------------------------------------------------
-- 3. Property-Scoped Activity Log Read Policy
--    Super admins keep full access via activity_logs_select_super.
--    Other active admins may see their own actions or permitted property logs.
-- -----------------------------------------------------------------------------
drop policy if exists activity_logs_select_property_scoped on public.activity_logs;
create policy activity_logs_select_property_scoped
  on public.activity_logs for select
  to authenticated
  using (
    private.is_active_admin()
    and (
      actor_id = (select auth.uid())
      or (property_id is not null and private.has_property_access(property_id))
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Transactional Publication & Lifecycle RPCs
-- -----------------------------------------------------------------------------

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

  select * into v_prop
  from public.properties
  where id = p_property_id
  for update;

  if not found then
    raise exception 'Property not found.';
  end if;

  v_old_slug := v_prop.slug;
  v_was_published := (v_prop.status = 'published');

  select * into v_draft
  from public.property_drafts
  where property_id = p_property_id
  for update;

  if found then
    v_has_draft := true;
    v_payload := coalesce(v_draft.draft_payload, '{}'::jsonb);
  else
    v_payload := '{}'::jsonb;
  end if;

  if v_has_draft then
    v_new_name := nullif(btrim(coalesce(v_payload->>'name', v_prop.name)), '');
    v_new_slug := lower(nullif(btrim(coalesce(v_payload->>'slug', v_prop.slug)), ''));

    if v_new_name is null then
      raise exception 'Property name is required before publishing.';
    end if;
    if v_new_slug is null or v_new_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
      raise exception 'Valid URL slug is required before publishing.';
    end if;

    if exists (
      select 1 from public.properties
      where slug = v_new_slug and id <> p_property_id
    ) then
      raise exception 'Another property already uses slug "%".', v_new_slug;
    end if;

    v_hero_media_id := case
      when v_payload ? 'heroMediaId' and nullif(v_payload->>'heroMediaId', '') is not null
        then (v_payload->>'heroMediaId')::uuid
      when v_payload ? 'heroMediaId'
        then null
      else v_prop.hero_media_id
    end;

    v_og_media_id := case
      when v_payload ? 'ogMediaId' and nullif(v_payload->>'ogMediaId', '') is not null
        then (v_payload->>'ogMediaId')::uuid
      when v_payload ? 'ogMediaId'
        then null
      else v_prop.og_media_id
    end;

    v_seo := v_payload->'seo';
    v_seo_og_media_id := case
      when v_seo is not null and jsonb_typeof(v_seo) = 'object' and nullif(v_seo->>'ogMediaId', '') is not null
        then (v_seo->>'ogMediaId')::uuid
      else v_og_media_id
    end;

    -- Validate all referenced media assets exist and are public_published
    if v_hero_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_hero_media_id and visibility = 'public_published'
    ) then
      raise exception 'Hero media asset must be published before publishing the property.';
    end if;

    if v_og_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_og_media_id and visibility = 'public_published'
    ) then
      raise exception 'Social sharing media asset must be published before publishing the property.';
    end if;

    if v_seo_og_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_seo_og_media_id and visibility = 'public_published'
    ) then
      raise exception 'SEO sharing media asset must be published before publishing the property.';
    end if;

    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      select count(*) into v_bad_media_count
      from jsonb_array_elements(v_payload->'gallery') as g
      where nullif(g->>'mediaAssetId', '') is not null
        and not exists (
          select 1 from public.media_assets m
          where m.id = (g->>'mediaAssetId')::uuid
            and m.visibility = 'public_published'
        );
      if v_bad_media_count > 0 then
        raise exception 'All gallery media assets must be published before publishing the property.';
      end if;
    end if;

    -- Only super_admin may change primary property designation
    v_want_primary := v_prop.is_primary;
    if v_payload ? 'isPrimary' and jsonb_typeof(v_payload->'isPrimary') = 'boolean' then
      if (v_payload->>'isPrimary')::boolean <> v_prop.is_primary then
        if v_role = 'super_admin' then
          v_want_primary := (v_payload->>'isPrimary')::boolean;
        end if;
      end if;
    end if;

    if v_want_primary and not v_prop.is_primary then
      update public.properties
      set is_primary = false
      where is_primary = true and id <> p_property_id;
    end if;

    -- Update core properties row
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
      languages = case
        when v_payload ? 'languages' and jsonb_typeof(v_payload->'languages') = 'array' and jsonb_array_length(v_payload->'languages') > 0
          then array(select jsonb_array_elements_text(v_payload->'languages'))
        else languages
      end,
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

    -- Maintain 301 redirects when slug changes on a previously published property
    if v_was_published and v_old_slug <> v_new_slug then
      insert into public.slug_redirects (source_path, destination_path, status_code, is_active)
      values
        ('/properties/' || v_old_slug, '/properties/' || v_new_slug, 301, true),
        ('/properties/' || v_old_slug || '/rooms', '/properties/' || v_new_slug || '/rooms', 301, true)
      on conflict (source_path) do update set
        destination_path = excluded.destination_path,
        status_code = 301,
        is_active = true;
    end if;

    -- Sync contacts
    if v_payload ? 'contacts' and jsonb_typeof(v_payload->'contacts') = 'array' then
      delete from public.property_contacts where property_id = p_property_id;
      v_idx := 0;
      for v_contact_item in select * from jsonb_array_elements(v_payload->'contacts') loop
        if nullif(btrim(coalesce(v_contact_item->>'value', '')), '') is not null
           and v_contact_item->>'contactType' in ('phone', 'whatsapp', 'email', 'directions', 'emergency') then
          insert into public.property_contacts (property_id, contact_type, label, value, is_public, is_primary, sort_order)
          values (
            p_property_id,
            v_contact_item->>'contactType',
            coalesce(nullif(btrim(v_contact_item->>'label'), ''), initcap(v_contact_item->>'contactType')),
            btrim(v_contact_item->>'value'),
            coalesce((v_contact_item->>'isPublic')::boolean, true),
            coalesce((v_contact_item->>'isPrimary')::boolean, false),
            coalesce((v_contact_item->>'sortOrder')::integer, v_idx)
          );
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync policies
    if v_payload ? 'policies' and jsonb_typeof(v_payload->'policies') = 'array' then
      delete from public.property_policies where property_id = p_property_id;
      v_idx := 0;
      for v_policy_item in select * from jsonb_array_elements(v_payload->'policies') loop
        if nullif(btrim(coalesce(v_policy_item->>'title', '')), '') is not null
           and nullif(btrim(coalesce(v_policy_item->>'description', '')), '') is not null then
          insert into public.property_policies (property_id, category_key, title, description, icon_key, sort_order, status)
          values (
            p_property_id,
            coalesce(nullif(btrim(v_policy_item->>'categoryKey'), ''), 'house_rules'),
            btrim(v_policy_item->>'title'),
            btrim(v_policy_item->>'description'),
            nullif(btrim(v_policy_item->>'iconKey'), ''),
            coalesce((v_policy_item->>'sortOrder')::integer, v_idx),
            case when v_policy_item->>'status' = 'archived' then 'archived' else 'published' end
          );
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync amenities
    if v_payload ? 'amenityIds' and jsonb_typeof(v_payload->'amenityIds') = 'array' then
      delete from public.property_amenities where property_id = p_property_id;
      v_idx := 0;
      for v_amenity_id in
        select distinct (val)::uuid
        from jsonb_array_elements_text(v_payload->'amenityIds') as val
        where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      loop
        if exists (select 1 from public.amenities where id = v_amenity_id) then
          insert into public.property_amenities (property_id, amenity_id, sort_order)
          values (p_property_id, v_amenity_id, v_idx)
          on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync experiences
    if v_payload ? 'experienceIds' and jsonb_typeof(v_payload->'experienceIds') = 'array' then
      delete from public.property_experiences where property_id = p_property_id;
      v_idx := 0;
      for v_experience_id in
        select distinct (val)::uuid
        from jsonb_array_elements_text(v_payload->'experienceIds') as val
        where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      loop
        if exists (select 1 from public.experiences where id = v_experience_id) then
          insert into public.property_experiences (property_id, experience_id, sort_order)
          values (p_property_id, v_experience_id, v_idx)
          on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync property-level gallery items (room_category_id IS NULL)
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      delete from public.gallery_items
      where property_id = p_property_id and room_category_id is null;
      v_idx := 0;
      for v_gallery_item in select * from jsonb_array_elements(v_payload->'gallery') loop
        if nullif(v_gallery_item->>'mediaAssetId', '') is not null then
          v_media_id := (v_gallery_item->>'mediaAssetId')::uuid;
          insert into public.gallery_items (
            property_id, room_category_id, gallery_category_id, media_asset_id,
            caption, is_featured, sort_order, status
          )
          values (
            p_property_id,
            null,
            nullif(v_gallery_item->>'galleryCategoryId', '')::uuid,
            v_media_id,
            nullif(btrim(v_gallery_item->>'caption'), ''),
            coalesce((v_gallery_item->>'isFeatured')::boolean, false),
            coalesce((v_gallery_item->>'sortOrder')::integer, v_idx),
            'published'
          );
          if v_gallery_item ? 'altText' then
            update public.media_assets
            set alt_text = coalesce(btrim(v_gallery_item->>'altText'), alt_text),
                caption = case when v_gallery_item ? 'caption' then nullif(btrim(v_gallery_item->>'caption'), '') else caption end
            where id = v_media_id;
          end if;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync SEO metadata
    if v_seo is not null and jsonb_typeof(v_seo) = 'object' then
      insert into public.seo_metadata (
        entity_type, entity_id, locale,
        draft_title, draft_description,
        published_title, published_description,
        canonical_path, og_media_id, noindex, status
      )
      values (
        'property',
        p_property_id,
        'en',
        nullif(btrim(v_seo->>'title'), ''),
        nullif(btrim(v_seo->>'description'), ''),
        nullif(btrim(v_seo->>'title'), ''),
        nullif(btrim(v_seo->>'description'), ''),
        nullif(btrim(v_seo->>'canonicalPath'), ''),
        v_seo_og_media_id,
        coalesce((v_seo->>'noindex')::boolean, false),
        'published'
      )
      on conflict (entity_type, entity_id, locale) do update set
        draft_title = excluded.draft_title,
        draft_description = excluded.draft_description,
        published_title = excluded.published_title,
        published_description = excluded.published_description,
        canonical_path = excluded.canonical_path,
        og_media_id = excluded.og_media_id,
        noindex = excluded.noindex,
        status = 'published';
    end if;

    update public.property_drafts
    set has_unpublished_changes = false,
        revision_version = revision_version + 1,
        updated_by = v_actor
    where property_id = p_property_id;
  else
    -- No draft staging row: publish the existing property row directly
    if v_prop.hero_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_prop.hero_media_id and visibility = 'public_published'
    ) then
      raise exception 'Hero media asset must be published before publishing the property.';
    end if;

    update public.properties set
      status = 'published',
      published_at = now(),
      archived_at = null
    where id = p_property_id;

    v_new_slug := v_prop.slug;
    v_hero_media_id := v_prop.hero_media_id;
    v_og_media_id := v_prop.og_media_id;
  end if;

  -- Rebuild published media_references for this property
  delete from public.media_references
  where entity_type = 'property' and entity_id = p_property_id;

  if v_hero_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
    values (v_hero_media_id, 'property', p_property_id, 'hero_media_id', true)
    on conflict do update set is_published = true;
  end if;

  if v_og_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
    values (v_og_media_id, 'property', p_property_id, 'og_media_id', true)
    on conflict do update set is_published = true;
  end if;

  insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
  select distinct gi.media_asset_id, 'property', p_property_id, 'gallery', true
  from public.gallery_items gi
  where gi.property_id = p_property_id
    and gi.room_category_id is null
    and gi.status = 'published'
  on conflict do update set is_published = true;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    'property_published',
    'property',
    p_property_id,
    p_property_id,
    jsonb_build_object('slug', v_new_slug, 'had_draft', v_has_draft)
  );

  return jsonb_build_object(
    'propertyId', p_property_id,
    'slug', v_new_slug,
    'status', 'published'
  );
end;
$$;

revoke all on function public.publish_property(uuid) from public, anon;
grant execute on function public.publish_property(uuid) to authenticated;

create or replace function public.set_property_lifecycle_status(
  p_property_id uuid,
  p_target_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_action text;
  v_slug text;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  if not private.can_publish_content() then
    raise exception 'Insufficient permissions to change property publication status.';
  end if;

  if not private.has_property_access(p_property_id) then
    raise exception 'Not authorized to modify this property.';
  end if;

  if p_target_status not in ('draft', 'archived') then
    raise exception 'Unsupported lifecycle status: %', p_target_status;
  end if;

  select slug into v_slug from public.properties where id = p_property_id for update;
  if not found then
    raise exception 'Property not found.';
  end if;

  if p_target_status = 'archived' then
    update public.properties
    set status = 'archived', archived_at = now(), is_primary = false
    where id = p_property_id;
    v_action := 'property_archived';
  else
    update public.properties
    set status = 'draft', archived_at = null
    where id = p_property_id;
    v_action := 'property_unpublished_or_restored';
  end if;

  update public.media_references
  set is_published = false
  where entity_type = 'property' and entity_id = p_property_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    v_action,
    'property',
    p_property_id,
    p_property_id,
    jsonb_build_object('target_status', p_target_status, 'slug', v_slug)
  );

  return jsonb_build_object(
    'propertyId', p_property_id,
    'slug', v_slug,
    'status', p_target_status
  );
end;
$$;

revoke all on function public.set_property_lifecycle_status(uuid, text) from public, anon;
grant execute on function public.set_property_lifecycle_status(uuid, text) to authenticated;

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
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  if not private.can_publish_content() then
    raise exception 'Insufficient permissions to publish accommodations.';
  end if;

  select * into v_rc
  from public.room_categories
  where id = p_room_category_id
  for update;

  if not found then
    raise exception 'Accommodation category not found.';
  end if;

  if not private.has_property_access(v_rc.property_id) then
    raise exception 'Not authorized to publish accommodations for this property.';
  end if;

  select slug into v_prop_slug from public.properties where id = v_rc.property_id;

  v_old_slug := v_rc.slug;
  v_was_published := (v_rc.status = 'published');

  select * into v_draft
  from public.room_category_drafts
  where room_category_id = p_room_category_id
  for update;

  if found then
    v_has_draft := true;
    v_payload := coalesce(v_draft.draft_payload, '{}'::jsonb);
  else
    v_payload := '{}'::jsonb;
  end if;

  if v_has_draft then
    v_new_name := nullif(btrim(coalesce(v_payload->>'name', v_rc.name)), '');
    v_new_slug := lower(nullif(btrim(coalesce(v_payload->>'slug', v_rc.slug)), ''));
    v_max_guests := coalesce(nullif(v_payload->>'maxGuests', '')::integer, v_rc.max_guests);

    if v_new_name is null then
      raise exception 'Accommodation name is required before publishing.';
    end if;
    if v_new_slug is null or v_new_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
      raise exception 'Valid URL slug is required before publishing.';
    end if;
    if v_max_guests is null or v_max_guests < 1 then
      raise exception 'Maximum guest capacity must be at least 1.';
    end if;

    if exists (
      select 1 from public.room_categories
      where property_id = v_rc.property_id and slug = v_new_slug and id <> p_room_category_id
    ) then
      raise exception 'Another accommodation in this property already uses slug "%".', v_new_slug;
    end if;

    v_hero_media_id := case
      when v_payload ? 'heroMediaId' and nullif(v_payload->>'heroMediaId', '') is not null
        then (v_payload->>'heroMediaId')::uuid
      when v_payload ? 'heroMediaId'
        then null
      else v_rc.hero_media_id
    end;

    v_seo := v_payload->'seo';
    v_seo_og_media_id := case
      when v_seo is not null and jsonb_typeof(v_seo) = 'object' and nullif(v_seo->>'ogMediaId', '') is not null
        then (v_seo->>'ogMediaId')::uuid
      else v_hero_media_id
    end;

    if v_hero_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_hero_media_id and visibility = 'public_published'
    ) then
      raise exception 'Room featured image must be published before publishing this accommodation.';
    end if;

    if v_seo_og_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_seo_og_media_id and visibility = 'public_published'
    ) then
      raise exception 'SEO sharing image must be published before publishing this accommodation.';
    end if;

    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      select count(*) into v_bad_media_count
      from jsonb_array_elements(v_payload->'gallery') as g
      where nullif(g->>'mediaAssetId', '') is not null
        and not exists (
          select 1 from public.media_assets m
          where m.id = (g->>'mediaAssetId')::uuid
            and m.visibility = 'public_published'
        );
      if v_bad_media_count > 0 then
        raise exception 'All room images must be published before publishing this accommodation.';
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
      values (
        '/properties/' || v_prop_slug || '/rooms/' || v_old_slug,
        '/properties/' || v_prop_slug || '/rooms/' || v_new_slug,
        301,
        true
      )
      on conflict (source_path) do update set
        destination_path = excluded.destination_path,
        status_code = 301,
        is_active = true;
    end if;

    -- Sync room amenities
    if v_payload ? 'amenityIds' and jsonb_typeof(v_payload->'amenityIds') = 'array' then
      delete from public.room_category_amenities where room_category_id = p_room_category_id;
      v_idx := 0;
      for v_amenity_id in
        select distinct (val)::uuid
        from jsonb_array_elements_text(v_payload->'amenityIds') as val
        where val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      loop
        if exists (select 1 from public.amenities where id = v_amenity_id) then
          insert into public.room_category_amenities (room_category_id, amenity_id, sort_order)
          values (p_room_category_id, v_amenity_id, v_idx)
          on conflict do nothing;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync room gallery items
    if v_payload ? 'gallery' and jsonb_typeof(v_payload->'gallery') = 'array' then
      delete from public.gallery_items where room_category_id = p_room_category_id;
      v_idx := 0;
      for v_gallery_item in select * from jsonb_array_elements(v_payload->'gallery') loop
        if nullif(v_gallery_item->>'mediaAssetId', '') is not null then
          v_media_id := (v_gallery_item->>'mediaAssetId')::uuid;
          insert into public.gallery_items (
            property_id, room_category_id, gallery_category_id, media_asset_id,
            caption, is_featured, sort_order, status
          )
          values (
            v_rc.property_id,
            p_room_category_id,
            nullif(v_gallery_item->>'galleryCategoryId', '')::uuid,
            v_media_id,
            nullif(btrim(v_gallery_item->>'caption'), ''),
            coalesce((v_gallery_item->>'isFeatured')::boolean, false),
            coalesce((v_gallery_item->>'sortOrder')::integer, v_idx),
            'published'
          );
          if v_gallery_item ? 'altText' then
            update public.media_assets
            set alt_text = coalesce(btrim(v_gallery_item->>'altText'), alt_text),
                caption = case when v_gallery_item ? 'caption' then nullif(btrim(v_gallery_item->>'caption'), '') else caption end
            where id = v_media_id;
          end if;
          v_idx := v_idx + 1;
        end if;
      end loop;
    end if;

    -- Sync room SEO metadata
    if v_seo is not null and jsonb_typeof(v_seo) = 'object' then
      insert into public.seo_metadata (
        entity_type, entity_id, locale,
        draft_title, draft_description,
        published_title, published_description,
        canonical_path, og_media_id, noindex, status
      )
      values (
        'room_category',
        p_room_category_id,
        'en',
        nullif(btrim(v_seo->>'title'), ''),
        nullif(btrim(v_seo->>'description'), ''),
        nullif(btrim(v_seo->>'title'), ''),
        nullif(btrim(v_seo->>'description'), ''),
        nullif(btrim(v_seo->>'canonicalPath'), ''),
        v_seo_og_media_id,
        coalesce((v_seo->>'noindex')::boolean, false),
        'published'
      )
      on conflict (entity_type, entity_id, locale) do update set
        draft_title = excluded.draft_title,
        draft_description = excluded.draft_description,
        published_title = excluded.published_title,
        published_description = excluded.published_description,
        canonical_path = excluded.canonical_path,
        og_media_id = excluded.og_media_id,
        noindex = excluded.noindex,
        status = 'published';
    end if;

    update public.room_category_drafts
    set has_unpublished_changes = false,
        revision_version = revision_version + 1,
        updated_by = v_actor
    where room_category_id = p_room_category_id;
  else
    if v_rc.hero_media_id is not null and not exists (
      select 1 from public.media_assets
      where id = v_rc.hero_media_id and visibility = 'public_published'
    ) then
      raise exception 'Room featured image must be published before publishing this accommodation.';
    end if;

    update public.room_categories set
      status = 'published',
      published_at = now(),
      archived_at = null
    where id = p_room_category_id;

    v_new_slug := v_rc.slug;
    v_hero_media_id := v_rc.hero_media_id;
  end if;

  -- Rebuild published media_references for this room category
  delete from public.media_references
  where entity_type = 'room_category' and entity_id = p_room_category_id;

  if v_hero_media_id is not null then
    insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
    values (v_hero_media_id, 'room_category', p_room_category_id, 'hero_media_id', true)
    on conflict do update set is_published = true;
  end if;

  insert into public.media_references (media_asset_id, entity_type, entity_id, field_name, is_published)
  select distinct gi.media_asset_id, 'room_category', p_room_category_id, 'gallery', true
  from public.gallery_items gi
  where gi.room_category_id = p_room_category_id
    and gi.status = 'published'
  on conflict do update set is_published = true;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    'room_published',
    'room_category',
    p_room_category_id,
    v_rc.property_id,
    jsonb_build_object('slug', v_new_slug, 'had_draft', v_has_draft)
  );

  return jsonb_build_object(
    'roomCategoryId', p_room_category_id,
    'propertyId', v_rc.property_id,
    'slug', v_new_slug,
    'status', 'published'
  );
end;
$$;

revoke all on function public.publish_room_category(uuid) from public, anon;
grant execute on function public.publish_room_category(uuid) to authenticated;

create or replace function public.set_room_lifecycle_status(
  p_room_category_id uuid,
  p_target_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_rc public.room_categories%rowtype;
  v_action text;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  if not private.can_publish_content() then
    raise exception 'Insufficient permissions to change accommodation publication status.';
  end if;

  if p_target_status not in ('draft', 'archived') then
    raise exception 'Unsupported lifecycle status: %', p_target_status;
  end if;

  select * into v_rc
  from public.room_categories
  where id = p_room_category_id
  for update;

  if not found then
    raise exception 'Accommodation category not found.';
  end if;

  if not private.has_property_access(v_rc.property_id) then
    raise exception 'Not authorized to modify accommodations for this property.';
  end if;

  if p_target_status = 'archived' then
    update public.room_categories
    set status = 'archived', archived_at = now()
    where id = p_room_category_id;
    v_action := 'room_archived';
  else
    update public.room_categories
    set status = 'draft', archived_at = null
    where id = p_room_category_id;
    v_action := 'room_unpublished_or_restored';
  end if;

  update public.media_references
  set is_published = false
  where entity_type = 'room_category' and entity_id = p_room_category_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    v_action,
    'room_category',
    p_room_category_id,
    v_rc.property_id,
    jsonb_build_object('target_status', p_target_status, 'slug', v_rc.slug)
  );

  return jsonb_build_object(
    'roomCategoryId', p_room_category_id,
    'propertyId', v_rc.property_id,
    'slug', v_rc.slug,
    'status', p_target_status
  );
end;
$$;

revoke all on function public.set_room_lifecycle_status(uuid, text) from public, anon;
grant execute on function public.set_room_lifecycle_status(uuid, text) to authenticated;
