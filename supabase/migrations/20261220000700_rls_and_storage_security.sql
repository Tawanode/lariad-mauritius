-- =============================================================================
-- Migration 0007: Authorization Helpers, Default-Deny RLS & Storage Security
-- Uses strict `TO anon` / `TO authenticated` clauses (never `auth.role()`),
-- never trusts user-editable `user_metadata`, and enforces `USING` + `WITH CHECK`.
-- =============================================================================

-- Private authorization helper functions (non-exposed schema)
create or replace function private.current_admin_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.role
  from public.admin_users u
  where u.id = (select auth.uid())
    and u.is_active = true
  limit 1;
$$;

create or replace function private.is_active_admin()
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
  );
$$;

create or replace function private.has_property_access(p_property_id uuid)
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
        u.role = 'super_admin'
        or exists (
          select 1
          from public.user_property_access a
          where a.admin_user_id = u.id
            and a.property_id = p_property_id
        )
      )
  );
$$;

revoke all on function private.current_admin_role() from public;
revoke all on function private.is_active_admin() from public;
revoke all on function private.has_property_access(uuid) from public;

grant execute on function private.current_admin_role() to authenticated;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.has_property_access(uuid) to authenticated;

-- Enable Row Level Security on EVERY application table (default-deny)
alter table public.admin_roles enable row level security;
alter table public.admin_users enable row level security;
alter table public.user_property_access enable row level security;
alter table public.activity_logs enable row level security;
alter table public.properties enable row level security;
alter table public.property_contacts enable row level security;
alter table public.property_policies enable row level security;
alter table public.room_categories enable row level security;
alter table public.bookable_units enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.room_category_amenities enable row level security;
alter table public.cms_pages enable row level security;
alter table public.cms_sections enable row level security;
alter table public.cms_publications enable row level security;
alter table public.cms_revisions enable row level security;
alter table public.content_translations enable row level security;
alter table public.published_content_translations enable row level security;
alter table public.navigation_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.media_assets enable row level security;
alter table public.media_references enable row level security;
alter table public.gallery_categories enable row level security;
alter table public.gallery_items enable row level security;
alter table public.experiences enable row level security;
alter table public.property_experiences enable row level security;
alter table public.reviews enable row level security;
alter table public.faqs enable row level security;
alter table public.seo_metadata enable row level security;
alter table public.slug_redirects enable row level security;
alter table public.enquiries enable row level security;
alter table public.integration_accounts enable row level security;
alter table public.external_accommodation_mappings enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_notes enable row level security;
alter table public.sync_runs enable row level security;
alter table public.webhook_events enable row level security;

-- -----------------------------------------------------------------------------
-- 1. Identity & Permissions Policies (ZERO anon access)
-- -----------------------------------------------------------------------------
create policy admin_roles_select_authenticated
  on public.admin_roles for select
  to authenticated
  using (private.is_active_admin());

create policy admin_users_select_self_or_super
  on public.admin_users for select
  to authenticated
  using (
    (select auth.uid()) = id
    or private.current_admin_role() = 'super_admin'
  );

create policy admin_users_insert_super
  on public.admin_users for insert
  to authenticated
  with check (private.current_admin_role() = 'super_admin');

create policy admin_users_update_super
  on public.admin_users for update
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

create policy admin_users_delete_super
  on public.admin_users for delete
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    and id <> (select auth.uid())
  );

create policy user_property_access_select_self_or_super
  on public.user_property_access for select
  to authenticated
  using (
    admin_user_id = (select auth.uid())
    or private.current_admin_role() = 'super_admin'
  );

create policy user_property_access_manage_super
  on public.user_property_access for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

create policy activity_logs_select_super
  on public.activity_logs for select
  to authenticated
  using (private.current_admin_role() = 'super_admin');

create policy activity_logs_insert_active_admin
  on public.activity_logs for insert
  to authenticated
  with check (
    private.is_active_admin()
    and actor_id = (select auth.uid())
  );

-- -----------------------------------------------------------------------------
-- 2. Public Published Content Policies (anon reads ONLY published rows)
-- -----------------------------------------------------------------------------
create policy properties_select_published
  on public.properties for select
  to anon, authenticated
  using (status = 'published');

create policy properties_select_admin
  on public.properties for select
  to authenticated
  using (private.has_property_access(id));

create policy properties_manage_admin
  on public.properties for all
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (private.current_admin_role() = 'property_manager' and private.has_property_access(id))
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (private.current_admin_role() = 'property_manager' and private.has_property_access(id))
  );

create policy property_contacts_select_published
  on public.property_contacts for select
  to anon, authenticated
  using (
    is_public = true
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published'
    )
  );

create policy property_contacts_manage_admin
  on public.property_contacts for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  );

create policy property_policies_select_published
  on public.property_policies for select
  to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published'
    )
  );

create policy property_policies_manage_admin
  on public.property_policies for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  );

create policy room_categories_select_published
  on public.room_categories for select
  to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published'
    )
  );

create policy room_categories_select_admin
  on public.room_categories for select
  to authenticated
  using (private.has_property_access(property_id));

create policy room_categories_manage_admin
  on public.room_categories for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  );

-- Physical bookable units are operational inventory (ZERO anon access)
create policy bookable_units_select_admin
  on public.bookable_units for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'operations_viewer')
    and private.has_property_access(property_id)
  );

create policy bookable_units_manage_admin
  on public.bookable_units for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager')
    and private.has_property_access(property_id)
  );

create policy amenities_select_public
  on public.amenities for select
  to anon, authenticated
  using (true);

create policy amenities_manage_admin
  on public.amenities for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy property_amenities_select_published
  on public.property_amenities for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published'
    )
  );

create policy property_amenities_manage_admin
  on public.property_amenities for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

create policy room_category_amenities_select_published
  on public.room_category_amenities for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.room_categories rc
      join public.properties p on p.id = rc.property_id
      where rc.id = room_category_id
        and rc.status = 'published'
        and p.status = 'published'
    )
  );

create policy room_category_amenities_manage_admin
  on public.room_category_amenities for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

-- -----------------------------------------------------------------------------
-- 3. CMS & Translation Policies (strict draft isolation!)
-- -----------------------------------------------------------------------------
create policy cms_pages_select_published
  on public.cms_pages for select
  to anon, authenticated
  using (status = 'published');

create policy cms_pages_select_admin
  on public.cms_pages for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  );

create policy cms_pages_manage_admin
  on public.cms_pages for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  );

-- cms_sections holds DRAFTS ONLY — ZERO anon access!
create policy cms_sections_manage_editorial
  on public.cms_sections for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and exists (
      select 1 from public.cms_pages cp
      where cp.id = page_id
        and (cp.property_id is null or private.has_property_access(cp.property_id))
    )
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and exists (
      select 1 from public.cms_pages cp
      where cp.id = page_id
        and (cp.property_id is null or private.has_property_access(cp.property_id))
    )
  );

-- cms_publications holds PUBLISHED SNAPSHOTS ONLY
create policy cms_publications_select_published
  on public.cms_publications for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.cms_pages cp
      where cp.id = page_id and cp.status = 'published'
    )
  );

create policy cms_revisions_select_editorial
  on public.cms_revisions for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

-- Draft translations (ZERO anon access)
create policy content_translations_manage_editorial
  on public.content_translations for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

-- Published translations snapshot
create policy published_content_translations_select_public
  on public.published_content_translations for select
  to anon, authenticated
  using (true);

create policy navigation_items_select_visible
  on public.navigation_items for select
  to anon, authenticated
  using (is_visible = true);

create policy navigation_items_manage_admin
  on public.navigation_items for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'content_editor'));

create policy site_settings_select_public
  on public.site_settings for select
  to anon, authenticated
  using (is_public = true);

create policy site_settings_manage_super
  on public.site_settings for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

-- -----------------------------------------------------------------------------
-- 4. Media & Supporting Content Policies
-- -----------------------------------------------------------------------------
create policy media_assets_select_public
  on public.media_assets for select
  to anon, authenticated
  using (visibility = 'public_published');

create policy media_assets_select_editorial
  on public.media_assets for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  );

create policy media_assets_manage_editorial
  on public.media_assets for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and (property_id is null or private.has_property_access(property_id))
  );

create policy media_references_manage_editorial
  on public.media_references for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy gallery_categories_select_public
  on public.gallery_categories for select
  to anon, authenticated
  using (true);

create policy gallery_categories_manage_editorial
  on public.gallery_categories for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy gallery_items_select_published
  on public.gallery_items for select
  to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.media_assets m
      where m.id = media_asset_id and m.visibility = 'public_published'
    )
  );

create policy gallery_items_manage_editorial
  on public.gallery_items for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy experiences_select_published
  on public.experiences for select
  to anon, authenticated
  using (status = 'published');

create policy experiences_manage_editorial
  on public.experiences for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy property_experiences_select_published
  on public.property_experiences for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published'
    )
  );

create policy property_experiences_manage_editorial
  on public.property_experiences for all
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  )
  with check (
    private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
    and private.has_property_access(property_id)
  );

create policy reviews_select_published
  on public.reviews for select
  to anon, authenticated
  using (status = 'published');

create policy reviews_manage_editorial
  on public.reviews for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy faqs_select_published
  on public.faqs for select
  to anon, authenticated
  using (status = 'published');

create policy faqs_manage_editorial
  on public.faqs for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy seo_metadata_select_published
  on public.seo_metadata for select
  to anon, authenticated
  using (status = 'published');

create policy seo_metadata_manage_editorial
  on public.seo_metadata for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor'));

create policy slug_redirects_select_active
  on public.slug_redirects for select
  to anon, authenticated
  using (is_active = true);

create policy slug_redirects_manage_admin
  on public.slug_redirects for all
  to authenticated
  using (private.current_admin_role() in ('super_admin', 'property_manager'))
  with check (private.current_admin_role() in ('super_admin', 'property_manager'));

-- -----------------------------------------------------------------------------
-- 5. Guest PII, Reservations & Integrations (ZERO anon access!)
--    Content Editors are strictly EXCLUDED from guest PII and reservations.
-- -----------------------------------------------------------------------------
create policy enquiries_select_ops
  on public.enquiries for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'operations_viewer')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

create policy enquiries_manage_ops
  on public.enquiries for update
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() = 'property_manager'
      and property_id is not null
      and private.has_property_access(property_id)
    )
  )
  with check (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() = 'property_manager'
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

create policy integration_accounts_manage_super
  on public.integration_accounts for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

create policy external_accommodation_mappings_select_ops
  on public.external_accommodation_mappings for select
  to authenticated
  using (
    private.current_admin_role() in ('super_admin', 'property_manager', 'operations_viewer')
    and private.has_property_access(property_id)
  );

create policy external_accommodation_mappings_manage_super
  on public.external_accommodation_mappings for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

create policy reservations_select_ops
  on public.reservations for select
  to authenticated
  using (
    private.current_admin_role() = 'super_admin'
    or (
      private.current_admin_role() in ('property_manager', 'operations_viewer')
      and property_id is not null
      and private.has_property_access(property_id)
    )
  );

create policy reservation_notes_select_ops
  on public.reservation_notes for select
  to authenticated
  using (
    exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (
          private.current_admin_role() = 'super_admin'
          or (
            private.current_admin_role() in ('property_manager', 'operations_viewer')
            and r.property_id is not null
            and private.has_property_access(r.property_id)
          )
        )
    )
  );

create policy reservation_notes_insert_ops
  on public.reservation_notes for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (
          private.current_admin_role() = 'super_admin'
          or (
            private.current_admin_role() = 'property_manager'
            and r.property_id is not null
            and private.has_property_access(r.property_id)
          )
        )
    )
  );

create policy sync_runs_select_super
  on public.sync_runs for select
  to authenticated
  using (private.current_admin_role() = 'super_admin');

create policy webhook_events_select_super
  on public.webhook_events for select
  to authenticated
  using (private.current_admin_role() = 'super_admin');

-- -----------------------------------------------------------------------------
-- 6. Supabase Storage Buckets & RLS Policies
--    - public-media: publicly readable ONLY for published website imagery
--    - private-draft-media: strictly private to authorized editorial admins
--    - admin-exports: strictly private to super_admin
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('private-draft-media', 'private-draft-media', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('admin-exports', 'admin-exports', false, 20971520, array['text/csv', 'application/json', 'application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- public-media: public SELECT, editorial INSERT/SELECT/UPDATE/DELETE (supports upsert)
create policy storage_public_media_select_public
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'public-media');

create policy storage_public_media_insert_editorial
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'public-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

create policy storage_public_media_update_editorial
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  )
  with check (
    bucket_id = 'public-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

create policy storage_public_media_delete_editorial
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'public-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

-- private-draft-media: ZERO anon access; editorial admins only
create policy storage_private_draft_select_editorial
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

create policy storage_private_draft_insert_editorial
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

create policy storage_private_draft_update_editorial
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  )
  with check (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

create policy storage_private_draft_delete_editorial
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'private-draft-media'
    and private.current_admin_role() in ('super_admin', 'property_manager', 'content_editor')
  );

-- admin-exports: super_admin only
create policy storage_admin_exports_manage_super
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'admin-exports'
    and private.current_admin_role() = 'super_admin'
  )
  with check (
    bucket_id = 'admin-exports'
    and private.current_admin_role() = 'super_admin'
  );
