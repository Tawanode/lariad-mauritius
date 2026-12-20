-- =============================================================================
-- Migration 0015: Phase 4 CMS Pages, Dynamic Templates, System-Page Guard,
--                 Optimistic Concurrency & Atomic Publishing RPCs
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Expand cms_pages.page_type to include global/property/room templates
-- -----------------------------------------------------------------------------
do $$
declare
  v_conname text;
begin
  select c.conname into v_conname
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'cms_pages'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%page_type%';

  if v_conname is not null then
    execute format('alter table public.cms_pages drop constraint %I', v_conname);
  end if;
end $$;

alter table public.cms_pages
  add constraint cms_pages_page_type_check check (
    page_type in (
      'home',
      'properties_index',
      'property_detail',
      'property_detail_template',
      'property_rooms_template',
      'room_detail_template',
      'rooms',
      'experiences',
      'gallery',
      'about',
      'contact',
      'custom'
    )
  );

-- -----------------------------------------------------------------------------
-- 2. Additive Non-Destructive Columns
-- -----------------------------------------------------------------------------
alter table public.cms_pages
  add column if not exists room_category_id uuid references public.room_categories(id) on delete set null,
  add column if not exists is_system_page boolean not null default false,
  add column if not exists draft_version integer not null default 1 check (draft_version >= 1),
  add column if not exists has_unpublished_changes boolean not null default false;

create index if not exists idx_cms_pages_type_scope
  on public.cms_pages(page_type, property_id, room_category_id, status);

alter table public.cms_revisions
  add column if not exists change_summary text,
  add column if not exists status text not null default 'published' check (status in ('published', 'restored', 'archived'));

alter table public.cms_sections
  add column if not exists is_deleted_draft boolean not null default false;

create index if not exists idx_cms_sections_page_active_order
  on public.cms_sections(page_id, is_deleted_draft, sort_order);

-- Least-privilege column grant check on cms_pages for anon
revoke select on public.cms_pages from anon;
grant select (
  id,
  property_id,
  room_category_id,
  slug,
  page_type,
  title,
  status,
  is_system_page,
  published_at,
  archived_at,
  created_at,
  updated_at
) on public.cms_pages to anon;

-- Keep cms_sections & cms_revisions strictly inaccessible to anon
revoke all on public.cms_sections from anon;
revoke all on public.cms_revisions from anon;
revoke insert, update, delete on public.cms_publications from authenticated;
revoke insert, update, delete on public.cms_revisions from authenticated;

-- -----------------------------------------------------------------------------
-- 3. Protect Built-In System Pages from Accidental Deletion
-- -----------------------------------------------------------------------------
create or replace function private.protect_system_cms_page()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_system_page = true then
    raise exception 'Built-in system page "%" cannot be permanently deleted.', old.slug;
  end if;
  return old;
end;
$$;

revoke all on function private.protect_system_cms_page() from public;

drop trigger if exists trg_cms_pages_protect_system on public.cms_pages;
create trigger trg_cms_pages_protect_system
  before delete on public.cms_pages
  for each row execute function private.protect_system_cms_page();

-- -----------------------------------------------------------------------------
-- 4. Helper: Recursively Extract Media UUIDs from Section JSONB
-- -----------------------------------------------------------------------------
create or replace function private.extract_media_ids_from_jsonb(p_doc jsonb)
returns setof uuid
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_key text;
  v_val jsonb;
  v_elem jsonb;
  v_text text;
begin
  if p_doc is null then
    return;
  end if;

  if jsonb_typeof(p_doc) = 'object' then
    for v_key, v_val in select * from jsonb_each(p_doc) loop
      if v_key in ('mediaAssetId', 'backgroundMediaId', 'imageMediaId', 'mediaId', 'ogMediaId')
         and jsonb_typeof(v_val) = 'string' then
        v_text := btrim(v_val #>> '{}');
        if v_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
          return next v_text::uuid;
        end if;
      elsif jsonb_typeof(v_val) in ('object', 'array') then
        return query select * from private.extract_media_ids_from_jsonb(v_val);
      end if;
    end loop;
  elsif jsonb_typeof(p_doc) = 'array' then
    for v_elem in select * from jsonb_array_elements(p_doc) loop
      if jsonb_typeof(v_elem) in ('object', 'array') then
        return query select * from private.extract_media_ids_from_jsonb(v_elem);
      end if;
    end loop;
  end if;
end;
$$;

revoke all on function private.extract_media_ids_from_jsonb(jsonb) from public;
grant execute on function private.extract_media_ids_from_jsonb(jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Hardened Atomic Publish RPC (Optimistic Concurrency + Media Check + Audit)
-- -----------------------------------------------------------------------------
create or replace function public.publish_cms_page(
  p_page_id uuid,
  p_locale text default 'en',
  p_change_summary text default null,
  p_expected_draft_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_can_publish boolean;
  v_page public.cms_pages%rowtype;
  v_next_version integer;
  v_snapshot jsonb;
  v_bad_media_count integer;
  v_media_id uuid;
  v_old_slug text;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  if p_locale not in ('en', 'fr') then
    raise exception 'Unsupported locale: %', p_locale;
  end if;

  select role, can_publish into v_role, v_can_publish
  from public.admin_users
  where id = v_actor and is_active = true;

  select * into v_page
  from public.cms_pages
  where id = p_page_id
  for update;

  if not found then
    raise exception 'CMS page not found.';
  end if;

  v_old_slug := v_page.slug;

  -- Authorization check: global/template pages require super_admin
  if v_role = 'super_admin' then
    null;
  elsif v_role = 'property_manager' then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Not authorized to publish this page.';
    end if;
  elsif v_role = 'content_editor' and v_can_publish = true then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Content editors may only publish assigned property pages when permitted.';
    end if;
  else
    raise exception 'Insufficient permissions to publish CMS pages.';
  end if;

  -- Optimistic concurrency check
  if p_expected_draft_version is not null and v_page.draft_version <> p_expected_draft_version then
    raise exception 'This page was modified by another administrator (expected draft v%, found v%). Reload before publishing.',
      p_expected_draft_version, v_page.draft_version;
  end if;

  -- Verify every referenced media UUID inside active visible draft sections
  select count(*) into v_bad_media_count
  from (
    select distinct private.extract_media_ids_from_jsonb(s.draft_content) as media_id
    from public.cms_sections s
    where s.page_id = p_page_id
      and s.is_deleted_draft = false
      and s.is_visible = true
  ) refs
  where refs.media_id is not null
    and not private.can_attach_published_media(refs.media_id, v_page.property_id);

  if v_bad_media_count > 0 then
    raise exception 'All images referenced in visible sections must be published and accessible for this page.';
  end if;

  select coalesce(max(version_number), 0) + 1
  into v_next_version
  from public.cms_revisions
  where page_id = p_page_id and locale = p_locale;

  -- Build immutable published snapshot (ONLY non-deleted visible sections)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'section_type', s.section_type,
        'variant', s.variant,
        'sort_order', s.sort_order,
        'is_visible', true,
        'content', s.draft_content
      )
      order by s.sort_order asc, s.created_at asc
    ),
    '[]'::jsonb
  )
  into v_snapshot
  from public.cms_sections s
  where s.page_id = p_page_id
    and s.is_deleted_draft = false
    and s.is_visible = true;

  -- Remove soft-deleted draft sections permanently upon publish
  delete from public.cms_sections
  where page_id = p_page_id and is_deleted_draft = true;

  -- Insert immutable revision snapshot
  insert into public.cms_revisions (
    page_id, locale, version_number, snapshot, published_by, change_summary, status
  )
  values (
    p_page_id, p_locale, v_next_version, v_snapshot, v_actor,
    nullif(btrim(p_change_summary), ''), 'published'
  );

  -- Atomically upsert live published snapshot
  insert into public.cms_publications (
    page_id, locale, version_number, snapshot, published_by, published_at
  )
  values (
    p_page_id, p_locale, v_next_version, v_snapshot, v_actor, now()
  )
  on conflict (page_id, locale) do update set
    version_number = excluded.version_number,
    snapshot = excluded.snapshot,
    published_by = excluded.published_by,
    published_at = excluded.published_at;

  -- Update page status and advance draft_version
  update public.cms_pages
  set
    status = 'published',
    published_at = now(),
    archived_at = null,
    has_unpublished_changes = false,
    draft_version = draft_version + 1
  where id = p_page_id;

  -- Sync published SEO metadata for this CMS page if a draft SEO row exists
  update public.seo_metadata
  set
    published_title = draft_title,
    published_description = draft_description,
    published_og_title = draft_og_title,
    published_og_description = draft_og_description,
    status = 'published'
  where entity_type = 'cms_page'
    and entity_id = p_page_id
    and locale = p_locale;

  -- Sync media_references for published CMS page
  delete from public.media_references
  where entity_type = 'cms_page' and entity_id = p_page_id;

  for v_media_id in
    select distinct private.extract_media_ids_from_jsonb(s.draft_content)
    from public.cms_sections s
    where s.page_id = p_page_id
      and s.is_deleted_draft = false
      and s.is_visible = true
  loop
    if v_media_id is not null then
      insert into public.media_references (
        media_asset_id, entity_type, entity_id, field_name, is_published
      )
      values (v_media_id, 'cms_page', p_page_id, 'section_content', true)
      on conflict (media_asset_id, entity_type, entity_id, field_name)
      do update set is_published = true;
    end if;
  end loop;

  insert into public.activity_logs (
    actor_id, action, entity_type, entity_id, property_id, metadata
  )
  values (
    v_actor,
    'cms_page_published',
    'cms_page',
    p_page_id,
    v_page.property_id,
    jsonb_build_object(
      'slug', v_old_slug,
      'locale', p_locale,
      'version', v_next_version,
      'section_count', jsonb_array_length(v_snapshot),
      'change_summary', nullif(btrim(p_change_summary), '')
    )
  );

  return jsonb_build_object(
    'pageId', p_page_id,
    'slug', v_old_slug,
    'locale', p_locale,
    'versionNumber', v_next_version,
    'draftVersion', v_page.draft_version + 1,
    'status', 'published'
  );
end;
$$;

revoke all on function public.publish_cms_page(uuid, text, text, integer) from public, anon;
grant execute on function public.publish_cms_page(uuid, text, text, integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Safe Lifecycle Status RPC (Unpublish / Archive for Non-System Pages)
-- -----------------------------------------------------------------------------
create or replace function public.set_cms_page_status(
  p_page_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_page public.cms_pages%rowtype;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  if p_status not in ('draft', 'archived') then
    raise exception 'Invalid lifecycle target status: %. Use publish_cms_page to publish.', p_status;
  end if;

  select role into v_role from public.admin_users where id = v_actor and is_active = true;
  select * into v_page from public.cms_pages where id = p_page_id for update;
  if not found then
    raise exception 'CMS page not found.';
  end if;

  if v_page.is_system_page = true then
    raise exception 'Built-in system page "%" cannot be unpublished or archived.', v_page.slug;
  end if;

  if v_role = 'super_admin' then
    null;
  elsif v_role = 'property_manager' and v_page.property_id is not null and private.has_property_access(v_page.property_id) then
    null;
  else
    raise exception 'Insufficient permissions to change status for this page.';
  end if;

  update public.cms_pages
  set
    status = p_status,
    archived_at = case when p_status = 'archived' then now() else null end,
    draft_version = draft_version + 1
  where id = p_page_id;

  insert into public.activity_logs (
    actor_id, action, entity_type, entity_id, property_id, metadata
  )
  values (
    v_actor,
    case when p_status = 'archived' then 'cms_page_archived' else 'cms_page_unpublished' end,
    'cms_page',
    p_page_id,
    v_page.property_id,
    jsonb_build_object('slug', v_page.slug, 'status', p_status)
  );

  return jsonb_build_object(
    'pageId', p_page_id,
    'slug', v_page.slug,
    'status', p_status
  );
end;
$$;

revoke all on function public.set_cms_page_status(uuid, text) from public, anon;
grant execute on function public.set_cms_page_status(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Restore Historical Revision into a New Draft (Never Mutates History)
-- -----------------------------------------------------------------------------
create or replace function public.restore_cms_revision_to_draft(
  p_page_id uuid,
  p_revision_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_page public.cms_pages%rowtype;
  v_rev public.cms_revisions%rowtype;
  v_elem jsonb;
  v_idx integer := 0;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  select role into v_role from public.admin_users where id = v_actor and is_active = true;
  if v_role not in ('super_admin', 'property_manager', 'content_editor') then
    raise exception 'Insufficient permissions to restore revisions.';
  end if;

  select * into v_page from public.cms_pages where id = p_page_id for update;
  if not found then
    raise exception 'CMS page not found.';
  end if;

  if v_role <> 'super_admin' then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Not authorized to restore revisions for this page.';
    end if;
  end if;

  select * into v_rev
  from public.cms_revisions
  where id = p_revision_id and page_id = p_page_id;

  if not found then
    raise exception 'Revision not found for this page.';
  end if;

  delete from public.cms_sections where page_id = p_page_id;

  if jsonb_typeof(v_rev.snapshot) = 'array' then
    for v_elem in select * from jsonb_array_elements(v_rev.snapshot) loop
      insert into public.cms_sections (
        page_id,
        section_type,
        variant,
        sort_order,
        is_visible,
        is_deleted_draft,
        draft_content,
        updated_by
      )
      values (
        p_page_id,
        v_elem->>'section_type',
        nullif(v_elem->>'variant', ''),
        coalesce((v_elem->>'sort_order')::integer, v_idx),
        coalesce((v_elem->>'is_visible')::boolean, true),
        false,
        coalesce(v_elem->'content', '{}'::jsonb),
        v_actor
      );
      v_idx := v_idx + 1;
    end loop;
  end if;

  update public.cms_pages
  set
    has_unpublished_changes = true,
    draft_version = draft_version + 1
  where id = p_page_id;

  insert into public.activity_logs (
    actor_id, action, entity_type, entity_id, property_id, metadata
  )
  values (
    v_actor,
    'cms_revision_restored',
    'cms_page',
    p_page_id,
    v_page.property_id,
    jsonb_build_object('revision_id', p_revision_id, 'version_number', v_rev.version_number)
  );

  return jsonb_build_object(
    'pageId', p_page_id,
    'restoredVersionNumber', v_rev.version_number,
    'draftVersion', v_page.draft_version + 1,
    'sectionCount', v_idx
  );
end;
$$;

revoke all on function public.restore_cms_revision_to_draft(uuid, uuid) from public, anon;
grant execute on function public.restore_cms_revision_to_draft(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 8. Discard Draft Changes (Revert cms_sections to Live Published Snapshot)
-- -----------------------------------------------------------------------------
create or replace function public.discard_cms_draft(
  p_page_id uuid,
  p_locale text default 'en'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_page public.cms_pages%rowtype;
  v_pub public.cms_publications%rowtype;
  v_elem jsonb;
  v_idx integer := 0;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  select role into v_role from public.admin_users where id = v_actor and is_active = true;
  if v_role not in ('super_admin', 'property_manager', 'content_editor') then
    raise exception 'Insufficient permissions to discard drafts.';
  end if;

  select * into v_page from public.cms_pages where id = p_page_id for update;
  if not found then
    raise exception 'CMS page not found.';
  end if;

  if v_role <> 'super_admin' then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Not authorized to modify drafts for this page.';
    end if;
  end if;

  select * into v_pub
  from public.cms_publications
  where page_id = p_page_id and locale = p_locale;

  if not found then
    raise exception 'No published snapshot exists yet for this page.';
  end if;

  delete from public.cms_sections where page_id = p_page_id;

  if jsonb_typeof(v_pub.snapshot) = 'array' then
    for v_elem in select * from jsonb_array_elements(v_pub.snapshot) loop
      insert into public.cms_sections (
        page_id,
        section_type,
        variant,
        sort_order,
        is_visible,
        is_deleted_draft,
        draft_content,
        updated_by
      )
      values (
        p_page_id,
        v_elem->>'section_type',
        nullif(v_elem->>'variant', ''),
        coalesce((v_elem->>'sort_order')::integer, v_idx),
        coalesce((v_elem->>'is_visible')::boolean, true),
        false,
        coalesce(v_elem->'content', '{}'::jsonb),
        v_actor
      );
      v_idx := v_idx + 1;
    end loop;
  end if;

  update public.cms_pages
  set
    has_unpublished_changes = false,
    draft_version = draft_version + 1
  where id = p_page_id;

  return jsonb_build_object(
    'pageId', p_page_id,
    'versionNumber', v_pub.version_number,
    'draftVersion', v_page.draft_version + 1
  );
end;
$$;

revoke all on function public.discard_cms_draft(uuid, text) from public, anon;
grant execute on function public.discard_cms_draft(uuid, text) to authenticated;
