-- =============================================================================
-- Migration 0008: Explicit Least-Privilege Data API Grants, Column Hardening,
--                 Cross-Property RLS Tightening & Storage Publish Gating
-- Required because automatic API grants are disabled on lescale-vanille-tahiti.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Schema & Default Grant Reset (Least-Privilege)
-- -----------------------------------------------------------------------------
revoke all on schema public from anon;
revoke all on schema public from authenticated;
grant usage on schema public to anon, authenticated;

-- Revoke all table privileges from anon & authenticated first for deterministic posture
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

-- -----------------------------------------------------------------------------
-- 2. Explicit Anonymous (`anon`) Grants — Published Public Read ONLY
--    Column-level restrictions prevent exposing draft/internal fields even on
--    published rows.
-- -----------------------------------------------------------------------------
grant select (
  id,
  slug,
  name,
  legal_name,
  licence_number,
  status,
  is_primary,
  timezone,
  currency,
  default_locale,
  short_description,
  full_description,
  address_line,
  city,
  region,
  postal_code,
  country_code,
  latitude,
  longitude,
  google_maps_url,
  google_maps_embed_url,
  languages,
  check_in_policy,
  check_out_policy,
  booking_mode,
  smoobu_booking_url,
  hero_media_id,
  og_media_id,
  published_at,
  created_at,
  updated_at
) on public.properties to anon;

grant select (
  id,
  entity_type,
  entity_id,
  locale,
  published_title,
  published_description,
  canonical_path,
  og_media_id,
  noindex,
  status,
  created_at,
  updated_at
) on public.seo_metadata to anon;

grant select (
  id,
  property_id,
  room_category_id,
  visibility,
  storage_bucket,
  storage_path,
  public_url,
  mime_type,
  size_bytes,
  width,
  height,
  alt_text,
  caption,
  focal_point,
  created_at,
  updated_at
) on public.media_assets to anon;

grant select on
  public.property_contacts,
  public.property_policies,
  public.room_categories,
  public.amenities,
  public.property_amenities,
  public.room_category_amenities,
  public.cms_pages,
  public.cms_publications,
  public.published_content_translations,
  public.navigation_items,
  public.site_settings,
  public.gallery_categories,
  public.gallery_items,
  public.experiences,
  public.property_experiences,
  public.reviews,
  public.faqs,
  public.slug_redirects
to anon;

-- Explicit zero-privilege posture for anon on all 16 private/draft/PII/ops tables
revoke all on
  public.admin_roles,
  public.admin_users,
  public.user_property_access,
  public.activity_logs,
  public.bookable_units,
  public.cms_sections,
  public.cms_revisions,
  public.content_translations,
  public.media_references,
  public.enquiries,
  public.integration_accounts,
  public.external_accommodation_mappings,
  public.reservations,
  public.reservation_notes,
  public.sync_runs,
  public.webhook_events
from anon;

-- -----------------------------------------------------------------------------
-- 3. Explicit Authenticated (`authenticated`) Grants — Matched to RLS Model
-- -----------------------------------------------------------------------------
-- Read-only operational / immutable tables
grant select on
  public.admin_roles,
  public.cms_revisions,
  public.reservations,
  public.sync_runs,
  public.webhook_events
to authenticated;

-- Append-only audit log (no UPDATE/DELETE grant; also protected by trigger)
grant select, insert on public.activity_logs to authenticated;

-- Guest enquiries & reservation notes (no DELETE grant)
grant select, insert, update on
  public.enquiries,
  public.reservation_notes
to authenticated;

-- Editable administrative, property, CMS, media & mapping tables (strictly RLS-gated)
grant select, insert, update, delete on
  public.admin_users,
  public.user_property_access,
  public.properties,
  public.property_contacts,
  public.property_policies,
  public.room_categories,
  public.bookable_units,
  public.amenities,
  public.property_amenities,
  public.room_category_amenities,
  public.cms_pages,
  public.cms_sections,
  public.cms_publications,
  public.content_translations,
  public.published_content_translations,
  public.navigation_items,
  public.site_settings,
  public.media_assets,
  public.media_references,
  public.gallery_categories,
  public.gallery_items,
  public.experiences,
  public.property_experiences,
  public.reviews,
  public.faqs,
  public.seo_metadata,
  public.slug_redirects,
  public.integration_accounts,
  public.external_accommodation_mappings
to authenticated;

-- Grant usage on sequences (defensive, though entities use UUIDs)
grant usage, select on all sequences in schema public to authenticated;

-- Ensure service_role retains full server-side access
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- -----------------------------------------------------------------------------
-- 4. Publish Authorization Helper & Safe Property-Folder Matcher
-- -----------------------------------------------------------------------------
create or replace function private.can_publish_content()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.id = (select auth.uid())
      and u.is_active = true
      and (
        u.role in ('super_admin', 'property_manager')
        or (u.role = 'content_editor' and u.can_publish = true)
      )
  );
$$;

revoke all on function private.can_publish_content() from public;
grant execute on function private.can_publish_content() to authenticated;

create or replace function private.can_access_storage_path(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folders text[];
  v_role text;
begin
  select private.current_admin_role() into v_role;
  if v_role is null then
    return false;
  end if;

  if v_role = 'super_admin' then
    return true;
  end if;

  v_folders := storage.foldername(p_object_name);

  if coalesce(array_length(v_folders, 1), 0) >= 2
     and v_folders[1] = 'properties'
     and v_folders[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return private.has_property_access(v_folders[2]::uuid);
  end if;

  return false;
end;
$$;

revoke all on function private.can_access_storage_path(text) from public;
grant execute on function private.can_access_storage_path(text) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Tighten Cross-Property RLS Policies on Supporting & CMS Tables
-- -----------------------------------------------------------------------------

-- gallery_items
drop policy if exists gallery_items_manage_editorial on public.gallery_items;
create policy gallery_items_manage_editorial
  on public.gallery_items for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (
        (property_id is not null and private.has_property_access(property_id))
        or (property_id is null and room_category_id is null)
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (
        (property_id is not null and private.has_property_access(property_id))
        or (property_id is null and room_category_id is null)
      )
    )
  );

-- reviews
drop policy if exists reviews_manage_editorial on public.reviews;
create policy reviews_manage_editorial
  on public.reviews for all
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

-- faqs
drop policy if exists faqs_manage_editorial on public.faqs;
create policy faqs_manage_editorial
  on public.faqs for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (property_id is null or private.has_property_access(property_id))
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (property_id is null or private.has_property_access(property_id))
    )
  );

-- room_category_amenities
drop policy if exists room_category_amenities_manage_admin on public.room_category_amenities;
create policy room_category_amenities_manage_admin
  on public.room_category_amenities for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.room_categories rc
        where rc.id = room_category_id
          and private.has_property_access(rc.property_id)
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.room_categories rc
        where rc.id = room_category_id
          and private.has_property_access(rc.property_id)
      )
    )
  );

-- cms_revisions (property-scoped for non-super-admins)
drop policy if exists cms_revisions_select_editorial on public.cms_revisions;
create policy cms_revisions_select_editorial
  on public.cms_revisions for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.cms_pages cp
        where cp.id = page_id
          and (cp.property_id is null or private.has_property_access(cp.property_id))
      )
    )
  );

-- seo_metadata (property-scoped by parent entity)
drop policy if exists seo_metadata_manage_editorial on public.seo_metadata;
create policy seo_metadata_manage_editorial
  on public.seo_metadata for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (
        (entity_type = 'property' and private.has_property_access(entity_id))
        or (
          entity_type = 'room_category'
          and exists (
            select 1 from public.room_categories rc
            where rc.id = entity_id and private.has_property_access(rc.property_id)
          )
        )
        or (
          entity_type = 'cms_page'
          and exists (
            select 1 from public.cms_pages cp
            where cp.id = entity_id
              and (cp.property_id is null or private.has_property_access(cp.property_id))
          )
        )
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (
        (entity_type = 'property' and private.has_property_access(entity_id))
        or (
          entity_type = 'room_category'
          and exists (
            select 1 from public.room_categories rc
            where rc.id = entity_id and private.has_property_access(rc.property_id)
          )
        )
        or (
          entity_type = 'cms_page'
          and exists (
            select 1 from public.cms_pages cp
            where cp.id = entity_id
              and (cp.property_id is null or private.has_property_access(cp.property_id))
          )
        )
      )
    )
  );

-- Restrict slug_redirects mutations to super_admin (global routing table)
drop policy if exists slug_redirects_manage_admin on public.slug_redirects;
create policy slug_redirects_manage_admin
  on public.slug_redirects for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

-- Prevent non-super admins from modifying property_id to NULL or reassigning published media blindly
drop policy if exists media_assets_select_editorial on public.media_assets;
create policy media_assets_select_editorial
  on public.media_assets for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

drop policy if exists media_assets_manage_editorial on public.media_assets;
create policy media_assets_manage_editorial
  on public.media_assets for all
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
      and (
        visibility = 'private_draft'
        or (visibility = 'public_published' and private.can_publish_content())
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Tighten Storage Policies: Publish Gate on `public-media` + Folder Scoping
-- -----------------------------------------------------------------------------
drop policy if exists storage_public_media_insert_editorial on storage.objects;
create policy storage_public_media_insert_editorial
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_public_media_update_editorial on storage.objects;
create policy storage_public_media_update_editorial
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
  )
  with check (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_public_media_delete_editorial on storage.objects;
create policy storage_public_media_delete_editorial
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_private_draft_select_editorial on storage.objects;
create policy storage_private_draft_select_editorial
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_private_draft_insert_editorial on storage.objects;
create policy storage_private_draft_insert_editorial
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_private_draft_update_editorial on storage.objects;
create policy storage_private_draft_update_editorial
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.can_access_storage_path(name)
  )
  with check (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.can_access_storage_path(name)
  );

drop policy if exists storage_private_draft_delete_editorial on storage.objects;
create policy storage_private_draft_delete_editorial
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.can_access_storage_path(name)
  );

-- -----------------------------------------------------------------------------
-- 7. Defense-in-Depth Trigger Preventing Deletion of Referenced Published Media
-- -----------------------------------------------------------------------------
create or replace function private.prevent_published_media_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.media_references
    where media_asset_id = old.id and is_published = true
  ) then
    raise exception 'Cannot delete media asset % while referenced by published content.', old.id;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_media_assets_prevent_published_delete on public.media_assets;
create trigger trg_media_assets_prevent_published_delete
  before delete on public.media_assets
  for each row execute function private.prevent_published_media_delete();

-- -----------------------------------------------------------------------------
-- 8. Explicit Execute Grants on Helper Functions
-- -----------------------------------------------------------------------------
grant usage on schema private to authenticated, service_role;
revoke all on function private.set_updated_at() from public;
revoke all on function private.prevent_self_privilege_escalation() from public;
revoke all on function private.protect_activity_logs() from public;
revoke all on function private.prevent_published_media_delete() from public;
