-- =============================================================================
-- Migration 0010: Phase 2 Security Hardening, Media Source Abstraction &
--                 Targeted Query-Pattern Indexes
--
-- Addresses:
--   1. Support for verified local optimized static WebP assets alongside
--      future Supabase Storage assets without fake Storage paths.
--   2. Storage overwrite/delete protection for referenced published media.
--   3. Strict revocation of direct authenticated writes to published snapshots
--      (`cms_publications`, `published_content_translations`).
--   4. Publish-permission gating for setting/mutating `status = 'published'` on
--      editorial tables (`cms_pages`, `gallery_items`, `reviews`, `faqs`, `seo_metadata`).
--   5. Global (`property_id IS NULL`) content isolation so property-scoped staff
--      cannot mutate global pages, navigation, catalogs, experiences, or global FAQs.
--   6. Targeted partial/composite indexes matching Phase 2 public read queries.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Media Source Abstraction (`supabase_storage` vs `local_static`)
-- -----------------------------------------------------------------------------
alter table public.media_assets
  add column if not exists source_type text not null default 'supabase_storage'
    check (source_type in ('supabase_storage', 'local_static'));

alter table public.media_assets
  alter column storage_bucket drop not null;

-- Drop the original inline bucket/visibility check constraint deterministically
do $$
declare
  v_conname text;
begin
  select c.conname into v_conname
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'media_assets'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%public_published%'
    and pg_get_constraintdef(c.oid) ilike '%storage_bucket%';

  if v_conname is not null then
    execute format('alter table public.media_assets drop constraint %I', v_conname);
  end if;
end $$;

alter table public.media_assets
  add constraint chk_media_assets_source_bucket_visibility
  check (
    (
      source_type = 'supabase_storage'
      and storage_bucket is not null
      and (
        (visibility = 'public_published' and storage_bucket = 'public-media') or
        (visibility = 'private_draft' and storage_bucket = 'private-draft-media') or
        (visibility = 'admin_export' and storage_bucket = 'admin-exports')
      )
    )
    or
    (
      source_type = 'local_static'
      and visibility = 'public_published'
      and storage_bucket is null
      and storage_path like '/images/%'
      and storage_path not like '%..%'
      and public_url = storage_path
    )
  );

-- Explicit column-level grant for `source_type` to anon (`uploaded_by` stays excluded)
grant select (source_type) on public.media_assets to anon;

-- Hero image reference on room categories
alter table public.room_categories
  add column if not exists hero_media_id uuid references public.media_assets(id) on delete restrict;

-- -----------------------------------------------------------------------------
-- 2. Storage Overwrite/Delete Protection for Referenced Published Media
-- -----------------------------------------------------------------------------
create or replace function private.is_storage_object_referenced_published(
  p_bucket_id text,
  p_object_name text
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
    where m.source_type = 'supabase_storage'
      and m.storage_bucket = p_bucket_id
      and m.storage_path = p_object_name
      and (
        exists (
          select 1 from public.media_references mr
          where mr.media_asset_id = m.id
            and mr.is_published = true
        )
        or exists (
          select 1 from public.properties p
          where (p.hero_media_id = m.id or p.og_media_id = m.id)
            and p.status = 'published'
        )
        or exists (
          select 1 from public.room_categories rc
          where rc.hero_media_id = m.id
            and rc.status = 'published'
        )
        or exists (
          select 1 from public.gallery_items gi
          where gi.media_asset_id = m.id
            and gi.status = 'published'
        )
        or exists (
          select 1 from public.experiences e
          where e.media_asset_id = m.id
            and e.status = 'published'
        )
        or exists (
          select 1 from public.seo_metadata sm
          where sm.og_media_id = m.id
            and sm.status = 'published'
        )
      )
  );
$$;

revoke all on function private.is_storage_object_referenced_published(text, text) from public;
grant execute on function private.is_storage_object_referenced_published(text, text) to authenticated;

drop policy if exists storage_public_media_update_editorial on storage.objects;
create policy storage_public_media_update_editorial
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
    and not private.is_storage_object_referenced_published(bucket_id, name)
  )
  with check (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
    and not private.is_storage_object_referenced_published(bucket_id, name)
  );

drop policy if exists storage_public_media_delete_editorial on storage.objects;
create policy storage_public_media_delete_editorial
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.can_publish_content()
    and private.can_access_storage_path(name)
    and not private.is_storage_object_referenced_published(bucket_id, name)
  );

-- -----------------------------------------------------------------------------
-- 3. Strict Protection of Published Snapshots & Editorial Publish Gating
-- -----------------------------------------------------------------------------
revoke insert, update, delete on
  public.cms_publications,
  public.published_content_translations
from authenticated;

-- Tighten private.publish_cms_page so ONLY super_admin can publish global pages
create or replace function private.publish_cms_page(
  p_page_id uuid,
  p_locale text default 'en'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_can_publish boolean;
  v_property_id uuid;
  v_next_version integer;
  v_snapshot jsonb;
begin
  if v_actor is null then
    raise exception 'Authentication required to publish content.';
  end if;

  if p_locale not in ('en', 'fr') then
    raise exception 'Unsupported locale: %', p_locale;
  end if;

  select role, can_publish into v_role, v_can_publish
  from public.admin_users
  where id = v_actor and is_active = true;

  if v_role is null then
    raise exception 'Active administrator account required.';
  end if;

  select property_id into v_property_id
  from public.cms_pages
  where id = p_page_id;

  if not found then
    raise exception 'CMS page not found.';
  end if;

  if v_role = 'super_admin' then
    null;
  elsif v_property_id is null then
    raise exception 'Only super_admin can publish global pages.';
  elsif v_role = 'property_manager' then
    if not exists (
      select 1 from public.user_property_access
      where admin_user_id = v_actor and property_id = v_property_id
    ) then
      raise exception 'Not authorized to publish this property page.';
    end if;
  elsif v_role = 'content_editor' and v_can_publish = true then
    if not exists (
      select 1 from public.user_property_access
      where admin_user_id = v_actor and property_id = v_property_id
    ) then
      raise exception 'Not authorized to publish this property page.';
    end if;
  else
    raise exception 'Insufficient permissions to publish content.';
  end if;

  select coalesce(max(version_number), 0) + 1
  into v_next_version
  from public.cms_revisions
  where page_id = p_page_id and locale = p_locale;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'section_type', s.section_type,
        'variant', s.variant,
        'sort_order', s.sort_order,
        'content', s.draft_content
      )
      order by s.sort_order asc
    ),
    '[]'::jsonb
  )
  into v_snapshot
  from public.cms_sections s
  where s.page_id = p_page_id and s.is_visible = true;

  insert into public.cms_revisions (page_id, locale, version_number, snapshot, published_by)
  values (p_page_id, p_locale, v_next_version, v_snapshot, v_actor);

  insert into public.cms_publications (page_id, locale, version_number, snapshot, published_by, published_at)
  values (p_page_id, p_locale, v_next_version, v_snapshot, v_actor, now())
  on conflict (page_id, locale) do update set
    version_number = excluded.version_number,
    snapshot = excluded.snapshot,
    published_by = excluded.published_by,
    published_at = excluded.published_at;

  update public.cms_pages
  set status = 'published', published_at = now()
  where id = p_page_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    'cms_page_published',
    'cms_page',
    p_page_id,
    v_property_id,
    jsonb_build_object('locale', p_locale, 'version', v_next_version)
  );

  return v_next_version;
end;
$$;

revoke all on function private.publish_cms_page(uuid, text) from public;
grant execute on function private.publish_cms_page(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Global Scope Isolation & Publish Gating on Editorial Tables
-- -----------------------------------------------------------------------------

-- cms_pages: property-scoped staff cannot touch global pages or publish without permission
drop policy if exists cms_pages_select_admin on public.cms_pages;
create policy cms_pages_select_admin
  on public.cms_pages for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

drop policy if exists cms_pages_manage_admin on public.cms_pages;
create policy cms_pages_manage_admin
  on public.cms_pages for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  );

-- cms_sections: property-scoped staff cannot touch sections of global pages
drop policy if exists cms_sections_manage_editorial on public.cms_sections;
create policy cms_sections_manage_editorial
  on public.cms_sections for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.cms_pages cp
        where cp.id = page_id
          and cp.property_id is not null
          and private.has_property_access(cp.property_id)
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.cms_pages cp
        where cp.id = page_id
          and cp.property_id is not null
          and private.has_property_access(cp.property_id)
      )
    )
  );

-- cms_revisions: property-scoped staff cannot read global revisions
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
          and cp.property_id is not null
          and private.has_property_access(cp.property_id)
      )
    )
  );

-- gallery_items: strict property scope + publish gate
drop policy if exists gallery_items_manage_editorial on public.gallery_items;
create policy gallery_items_manage_editorial
  on public.gallery_items for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  );

-- reviews: strict property scope + publish gate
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
      and (status <> 'published' or private.can_publish_content())
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  );

-- faqs: strict property scope + publish gate
drop policy if exists faqs_manage_editorial on public.faqs;
create policy faqs_manage_editorial
  on public.faqs for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and property_id is not null
      and private.has_property_access(property_id)
      and (status <> 'published' or private.can_publish_content())
    )
  );

-- seo_metadata: strict property scope + publish gate
drop policy if exists seo_metadata_manage_editorial on public.seo_metadata;
create policy seo_metadata_manage_editorial
  on public.seo_metadata for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (status <> 'published' or private.can_publish_content())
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
              and cp.property_id is not null
              and private.has_property_access(cp.property_id)
          )
        )
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and (status <> 'published' or private.can_publish_content())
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
              and cp.property_id is not null
              and private.has_property_access(cp.property_id)
          )
        )
      )
    )
  );

-- Global navigation & catalogs: mutations restricted to super_admin
drop policy if exists navigation_items_manage_admin on public.navigation_items;
create policy navigation_items_manage_admin
  on public.navigation_items for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists amenities_manage_admin on public.amenities;
create policy amenities_manage_admin
  on public.amenities for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists gallery_categories_manage_editorial on public.gallery_categories;
create policy gallery_categories_manage_editorial
  on public.gallery_categories for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists experiences_manage_editorial on public.experiences;
create policy experiences_manage_editorial
  on public.experiences for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists media_references_manage_editorial on public.media_references;
create policy media_references_manage_editorial
  on public.media_references for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.media_assets m
        where m.id = media_asset_id
          and m.property_id is not null
          and private.has_property_access(m.property_id)
      )
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'content_editor')
      and exists (
        select 1 from public.media_assets m
        where m.id = media_asset_id
          and m.property_id is not null
          and private.has_property_access(m.property_id)
      )
    )
  );

drop policy if exists content_translations_manage_editorial on public.content_translations;
create policy content_translations_manage_editorial
  on public.content_translations for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

-- -----------------------------------------------------------------------------
-- 5. Targeted Query-Pattern Indexes (Phase 2 Public Read Paths)
-- -----------------------------------------------------------------------------
create index if not exists idx_gallery_items_property_status_order
  on public.gallery_items(property_id, status, sort_order)
  where property_id is not null;

create index if not exists idx_gallery_items_room_status_order
  on public.gallery_items(room_category_id, status, sort_order)
  where room_category_id is not null;

create index if not exists idx_faqs_property_scope_status_order
  on public.faqs(property_id, page_scope, status, sort_order);

create index if not exists idx_media_assets_room_visibility
  on public.media_assets(room_category_id, visibility)
  where room_category_id is not null;
