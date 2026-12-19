-- =============================================================================
-- Migration 0005: Media Assets, References, Gallery, Experiences, Reviews,
--                 FAQs, SEO Metadata, Redirects & Enquiries
-- =============================================================================

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  room_category_id uuid references public.room_categories(id) on delete set null,
  visibility text not null default 'private_draft'
    check (visibility in ('private_draft', 'public_published', 'admin_export')),
  storage_bucket text not null
    check (storage_bucket in ('public-media', 'private-draft-media', 'admin-exports')),
  storage_path text not null unique,
  public_url text,
  mime_type text not null
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 8388608),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text not null default '',
  caption text,
  focal_point jsonb,
  uploaded_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Enforce bucket/visibility consistency so drafts can never be placed in public bucket
  check (
    (visibility = 'public_published' and storage_bucket = 'public-media') or
    (visibility = 'private_draft' and storage_bucket = 'private-draft-media') or
    (visibility = 'admin_export' and storage_bucket = 'admin-exports')
  )
);

create index if not exists idx_media_assets_visibility_property
  on public.media_assets(visibility, property_id);

create trigger trg_media_assets_updated_at
  before update on public.media_assets
  for each row execute function private.set_updated_at();

-- Attach media FKs on properties now that media_assets exists
alter table public.properties
  add constraint fk_properties_hero_media
  foreign key (hero_media_id) references public.media_assets(id) on delete restrict;

alter table public.properties
  add constraint fk_properties_og_media
  foreign key (og_media_id) references public.media_assets(id) on delete restrict;

-- Media reference tracking prevents accidental deletion of published assets
create table if not exists public.media_references (
  id uuid primary key default gen_random_uuid(),
  media_asset_id uuid not null references public.media_assets(id) on delete restrict,
  entity_type text not null,
  entity_id uuid not null,
  field_name text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (media_asset_id, entity_type, entity_id, field_name)
);

create index if not exists idx_media_references_asset
  on public.media_references(media_asset_id);

-- Gallery categories & items
create table if not exists public.gallery_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_gallery_categories_updated_at
  before update on public.gallery_categories
  for each row execute function private.set_updated_at();

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  room_category_id uuid references public.room_categories(id) on delete set null,
  gallery_category_id uuid references public.gallery_categories(id) on delete set null,
  media_asset_id uuid not null references public.media_assets(id) on delete restrict,
  caption text,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_items_status_order
  on public.gallery_items(status, sort_order);

create trigger trg_gallery_items_updated_at
  before update on public.gallery_items
  for each row execute function private.set_updated_at();

-- Destination experiences & property links
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text,
  description text,
  distance_label text,
  travel_time_label text,
  directions_url text,
  media_asset_id uuid references public.media_assets(id) on delete restrict,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_experiences_updated_at
  before update on public.experiences
  for each row execute function private.set_updated_at();

create table if not exists public.property_experiences (
  property_id uuid not null references public.properties(id) on delete cascade,
  experience_id uuid not null references public.experiences(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (property_id, experience_id)
);

-- Guest reviews / highlight themes
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  title text,
  author_name text,
  source_label text,
  quote text not null,
  rating numeric(3, 1) check (rating is null or (rating >= 0 and rating <= 10)),
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reviews_status_property
  on public.reviews(status, property_id, sort_order);

create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function private.set_updated_at();

-- FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  page_scope text not null,
  question text not null,
  answer text not null,
  cta_label text,
  cta_href text,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_faqs_scope_status
  on public.faqs(page_scope, status, sort_order);

create trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function private.set_updated_at();

-- SEO metadata (strict draft vs published values)
create table if not exists public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('cms_page', 'property', 'room_category')),
  entity_id uuid not null,
  locale text not null default 'en' check (locale in ('en', 'fr')),
  draft_title text,
  draft_description text,
  published_title text,
  published_description text,
  canonical_path text,
  og_media_id uuid references public.media_assets(id) on delete restrict,
  noindex boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id, locale)
);

create trigger trg_seo_metadata_updated_at
  before update on public.seo_metadata
  for each row execute function private.set_updated_at();

-- URL redirect manager
create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text not null unique,
  destination_path text not null,
  status_code integer not null default 301 check (status_code in (301, 302, 307, 308)),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_slug_redirects_updated_at
  before update on public.slug_redirects
  for each row execute function private.set_updated_at();

-- Guest enquiries (PRIVATE — contains guest PII, ZERO anon read)
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  room_category_id uuid references public.room_categories(id) on delete set null,
  enquiry_type text not null check (enquiry_type in ('accommodation', 'general')),
  full_name text not null,
  email text,
  phone text,
  check_in date,
  check_out date,
  adults integer check (adults is null or adults > 0),
  children integer check (children is null or children >= 0),
  message text,
  channel text not null default 'whatsapp_form',
  status text not null default 'new' check (status in ('new', 'contacted', 'resolved', 'archived')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_status_created
  on public.enquiries(status, created_at desc);
create index if not exists idx_enquiries_property
  on public.enquiries(property_id, created_at desc)
  where property_id is not null;

create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function private.set_updated_at();
