-- =============================================================================
-- Migration 0004: Section-Based CMS (Strict Draft vs Published Isolation)
--                 & Multilingual Infrastructure (EN / FR)
-- =============================================================================

-- Page registry (status controls public visibility)
create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  slug text not null unique,
  page_type text not null check (page_type in (
    'home',
    'properties_index',
    'property_detail',
    'rooms',
    'experiences',
    'gallery',
    'about',
    'contact',
    'custom'
  )),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cms_pages_status_type
  on public.cms_pages(status, page_type);

create trigger trg_cms_pages_updated_at
  before update on public.cms_pages
  for each row execute function private.set_updated_at();

-- PRIVATE EDITORIAL DRAFTS (NEVER readable by anonymous visitors)
create table if not exists public.cms_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  section_type text not null,
  variant text,
  sort_order integer not null default 0 check (sort_order >= 0),
  is_visible boolean not null default true,
  draft_content jsonb not null default '{}'::jsonb,
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cms_sections_page_order
  on public.cms_sections(page_id, sort_order);

create trigger trg_cms_sections_updated_at
  before update on public.cms_sections
  for each row execute function private.set_updated_at();

-- PUBLISHED IMMUTABLE SNAPSHOTS (ONLY public-facing CMS table readable by anon)
create table if not exists public.cms_publications (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'fr')),
  version_number integer not null check (version_number > 0),
  snapshot jsonb not null,
  published_by uuid references public.admin_users(id) on delete set null,
  published_at timestamptz not null default now(),
  unique (page_id, locale)
);

-- Historical publication revisions (admin-only, append-only)
create table if not exists public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.cms_pages(id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'fr')),
  version_number integer not null check (version_number > 0),
  snapshot jsonb not null,
  published_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (page_id, locale, version_number)
);

create index if not exists idx_cms_revisions_page
  on public.cms_revisions(page_id, locale, version_number desc);

-- Transactional draft-to-publish function (called strictly by authorized admins)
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
    -- Allowed globally
    null;
  elsif v_role = 'property_manager' then
    if v_property_id is null or not exists (
      select 1 from public.user_property_access
      where admin_user_id = v_actor and property_id = v_property_id
    ) then
      raise exception 'Not authorized to publish this property page.';
    end if;
  elsif v_role = 'content_editor' and v_can_publish = true then
    if v_property_id is not null and not exists (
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

-- Editorial draft translations (NEVER publicly readable)
create table if not exists public.content_translations (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in (
    'property',
    'room_category',
    'property_policy',
    'navigation_item',
    'cms_section',
    'faq',
    'experience',
    'seo_metadata'
  )),
  entity_id uuid not null,
  locale text not null check (locale in ('en', 'fr')),
  field_name text not null,
  draft_value text not null,
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id, locale, field_name)
);

create trigger trg_content_translations_updated_at
  before update on public.content_translations
  for each row execute function private.set_updated_at();

-- Published translation snapshots (ONLY public-readable translation table)
create table if not exists public.published_content_translations (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  locale text not null check (locale in ('en', 'fr')),
  field_name text not null,
  published_value text not null,
  published_at timestamptz not null default now(),
  unique (entity_type, entity_id, locale, field_name)
);

-- Navigation items
create table if not exists public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  location text not null check (location in ('header', 'footer_explore', 'footer_legal')),
  label text not null,
  href text not null,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_navigation_items_updated_at
  before update on public.navigation_items
  for each row execute function private.set_updated_at();

-- Global site settings (private unless explicitly flagged `is_public = true`)
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  updated_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function private.set_updated_at();
