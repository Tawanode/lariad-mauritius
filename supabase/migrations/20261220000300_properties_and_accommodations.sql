-- =============================================================================
-- Migration 0003: Properties, Contacts, Policies, Room Categories, Units & Amenities
-- =============================================================================

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  legal_name text,
  licence_number text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_primary boolean not null default false,
  timezone text not null default 'Pacific/Tahiti',
  currency text not null default 'XPF',
  default_locale text not null default 'en' check (default_locale in ('en', 'fr')),
  short_description text,
  full_description text,
  address_line text,
  city text,
  region text,
  postal_code text,
  country_code text not null default 'PF',
  latitude double precision,
  longitude double precision,
  google_maps_url text,
  google_maps_embed_url text,
  languages text[] not null default array['en', 'fr'],
  check_in_policy text,
  check_out_policy text,
  booking_mode text not null default 'enquiry_only' check (booking_mode in ('smoobu_embed', 'smoobu_link', 'enquiry_only')),
  smoobu_booking_url text,
  smoobu_account_id text,
  hero_media_id uuid,
  og_media_id uuid,
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_properties_status_slug
  on public.properties(status, slug);

create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function private.set_updated_at();

-- Attach FK from user_property_access -> properties now that properties exists
alter table public.user_property_access
  add constraint fk_user_property_access_property
  foreign key (property_id) references public.properties(id) on delete cascade;

-- Property contacts (phone, WhatsApp, email, directions)
create table if not exists public.property_contacts (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  contact_type text not null check (contact_type in ('phone', 'whatsapp', 'email', 'directions', 'emergency')),
  label text not null,
  value text not null,
  is_public boolean not null default true,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_contacts_property
  on public.property_contacts(property_id, sort_order);

create trigger trg_property_contacts_updated_at
  before update on public.property_contacts
  for each row execute function private.set_updated_at();

-- Property policies
create table if not exists public.property_policies (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  category_key text not null,
  title text not null,
  description text not null,
  icon_key text,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_policies_property_status
  on public.property_policies(property_id, status, sort_order);

create trigger trg_property_policies_updated_at
  before update on public.property_policies
  for each row execute function private.set_updated_at();

-- Public accommodation categories (distinct from physical bookable units)
create table if not exists public.room_categories (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete restrict,
  slug text not null,
  name text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  max_guests integer not null check (max_guests > 0),
  max_adults integer check (max_adults is null or max_adults > 0),
  max_children integer check (max_children is null or max_children >= 0),
  bed_configuration text,
  size_sqm numeric(6, 2) check (size_sqm is null or size_sqm > 0),
  short_description text,
  full_description text,
  booking_url_override text,
  sort_order integer not null default 0,
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, slug),
  -- Composite unique key enforces same-property FK integrity from bookable_units
  unique (id, property_id)
);

create index if not exists idx_room_categories_property_status
  on public.room_categories(property_id, status, sort_order);

create trigger trg_room_categories_updated_at
  before update on public.room_categories
  for each row execute function private.set_updated_at();

-- Physical bookable units (mapped 1:1 to external channel/PMS accommodations)
create table if not exists public.bookable_units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete restrict,
  room_category_id uuid not null,
  unit_code text not null,
  unit_name text not null,
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, unit_code),
  unique (id, property_id),
  -- Database-level guarantee that a unit cannot reference a room from another property
  foreign key (room_category_id, property_id)
    references public.room_categories(id, property_id) on delete restrict
);

create index if not exists idx_bookable_units_property
  on public.bookable_units(property_id, is_active);
create index if not exists idx_bookable_units_category
  on public.bookable_units(room_category_id);

create trigger trg_bookable_units_updated_at
  before update on public.bookable_units
  for each row execute function private.set_updated_at();

-- Reusable master amenities catalog
create table if not exists public.amenities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  icon_key text not null,
  scope text not null default 'private' check (scope in ('private', 'shared', 'on_site', 'service', 'safety')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_amenities_updated_at
  before update on public.amenities
  for each row execute function private.set_updated_at();

create table if not exists public.property_amenities (
  property_id uuid not null references public.properties(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete restrict,
  sort_order integer not null default 0,
  primary key (property_id, amenity_id)
);

create table if not exists public.room_category_amenities (
  room_category_id uuid not null references public.room_categories(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete restrict,
  sort_order integer not null default 0,
  primary key (room_category_id, amenity_id)
);
