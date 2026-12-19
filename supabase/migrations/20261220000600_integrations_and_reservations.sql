-- =============================================================================
-- Migration 0006: Integrations, External Mappings, Reservations & Sync Logs
-- All tables are strictly admin-only. No plaintext API secrets stored here.
-- =============================================================================

create table if not exists public.integration_accounts (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('smoobu')),
  label text not null,
  external_account_id text,
  credential_env_prefix text,
  webhook_endpoint_url text,
  is_enabled boolean not null default false,
  last_sync_at timestamptz,
  last_sync_status text check (last_sync_status is null or last_sync_status in ('succeeded', 'partial', 'failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, label)
);

create trigger trg_integration_accounts_updated_at
  before update on public.integration_accounts
  for each row execute function private.set_updated_at();

-- Scoped 1:1 mappings between external PMS accommodations and bookable units
create table if not exists public.external_accommodation_mappings (
  id uuid primary key default gen_random_uuid(),
  integration_account_id uuid not null references public.integration_accounts(id) on delete restrict,
  external_accommodation_id text not null,
  external_accommodation_name text,
  property_id uuid not null references public.properties(id) on delete restrict,
  bookable_unit_id uuid not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Prevent duplicate external mappings per integration account
  unique (integration_account_id, external_accommodation_id),
  -- Enforce property consistency between mapping and bookable unit
  foreign key (bookable_unit_id, property_id)
    references public.bookable_units(id, property_id) on delete restrict
);

-- Prevent a single active unit from being mapped twice to the same provider account
create unique index if not exists idx_unique_active_unit_per_integration
  on public.external_accommodation_mappings(integration_account_id, bookable_unit_id)
  where is_active = true;

create trigger trg_external_accommodation_mappings_updated_at
  before update on public.external_accommodation_mappings
  for each row execute function private.set_updated_at();

-- Operational reservation mirror (NEVER deleted when properties/rooms are archived)
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  integration_account_id uuid not null references public.integration_accounts(id) on delete restrict,
  external_reservation_id text not null,
  external_accommodation_id text,
  property_id uuid references public.properties(id) on delete set null,
  bookable_unit_id uuid references public.bookable_units(id) on delete set null,
  channel_name text,
  channel_id text,
  status text not null check (status in ('confirmed', 'modified', 'cancelled', 'blocked')),
  arrival_date date not null,
  departure_date date not null,
  check (departure_date >= arrival_date),
  nights integer generated always as (departure_date - arrival_date) stored,
  adults integer check (adults is null or adults >= 0),
  children integer check (children is null or children >= 0),
  guest_name text,
  guest_email text,
  guest_phone text,
  guest_language text,
  total_price numeric(12, 2),
  currency text,
  commission_included numeric(12, 2),
  external_created_at timestamptz,
  external_updated_at timestamptz,
  synced_at timestamptz not null default now(),
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- External reservation uniqueness scoped strictly to the integration account
  unique (integration_account_id, external_reservation_id)
);

create index if not exists idx_reservations_property_dates
  on public.reservations(property_id, arrival_date, departure_date)
  where status <> 'cancelled';
create index if not exists idx_reservations_unit_dates
  on public.reservations(bookable_unit_id, arrival_date, departure_date);

create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function private.set_updated_at();

-- Internal operational notes linked to reservations (admin-only)
create table if not exists public.reservation_notes (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  author_id uuid references public.admin_users(id) on delete set null,
  note text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservation_notes_reservation
  on public.reservation_notes(reservation_id, created_at desc);

create trigger trg_reservation_notes_updated_at
  before update on public.reservation_notes
  for each row execute function private.set_updated_at();

-- Sync run execution history & concurrency visibility
create table if not exists public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  integration_account_id uuid not null references public.integration_accounts(id) on delete restrict,
  trigger_type text not null check (trigger_type in ('initial', 'webhook', 'scheduled', 'manual')),
  status text not null check (status in ('running', 'succeeded', 'partial', 'failed')),
  records_fetched integer not null default 0,
  records_upserted integer not null default 0,
  records_cancelled integer not null default 0,
  error_message text,
  triggered_by uuid references public.admin_users(id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists idx_sync_runs_account_started
  on public.sync_runs(integration_account_id, started_at desc);

-- Raw incoming webhook audit queue
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  integration_account_id uuid not null references public.integration_accounts(id) on delete restrict,
  event_key text,
  action text,
  external_resource_id text,
  verification_status text not null check (verification_status in ('verified', 'rejected')),
  processing_status text not null default 'received' check (processing_status in ('received', 'processed', 'ignored', 'failed')),
  payload jsonb,
  error_message text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists idx_webhook_events_account_received
  on public.webhook_events(integration_account_id, received_at desc);
