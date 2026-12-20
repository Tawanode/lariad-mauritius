-- =============================================================================
-- Migration 0017: Phase 5A Smoobu Health Tracking, Accommodation Discovery,
--                 Mapping History Protection & Booking Engine Configuration
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Extend public.integration_accounts with connection health & Booking.com status
-- -----------------------------------------------------------------------------
alter table public.integration_accounts
  add column if not exists connection_status text not null default 'not_configured'
    check (connection_status in (
      'not_configured',
      'configured_unverified',
      'connected_verified',
      'auth_failed',
      'permission_denied',
      'temporarily_unavailable',
      'disabled'
    )),
  add column if not exists last_verified_at timestamptz,
  add column if not exists last_failed_at timestamptz,
  add column if not exists last_discovery_at timestamptz,
  add column if not exists account_display_name text,
  add column if not exists booking_com_status text not null default 'not_established'
    check (booking_com_status in (
      'confirmed',
      'client_reported_unverified',
      'not_established',
      'unavailable'
    )),
  add column if not exists booking_com_notes text;

-- -----------------------------------------------------------------------------
-- 2. Discovered external accommodations (admin-only, ZERO anon access)
-- -----------------------------------------------------------------------------
create table if not exists public.external_accommodations (
  id uuid primary key default gen_random_uuid(),
  integration_account_id uuid not null references public.integration_accounts(id) on delete cascade,
  external_accommodation_id text not null,
  name text not null,
  max_occupancy integer check (max_occupancy is null or max_occupancy > 0),
  currency text,
  timezone text,
  room_type text,
  is_available_externally boolean not null default true,
  last_seen_at timestamptz not null default now(),
  raw_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (integration_account_id, external_accommodation_id)
);

create index if not exists idx_external_accommodations_account
  on public.external_accommodations(integration_account_id, name);

create trigger trg_external_accommodations_updated_at
  before update on public.external_accommodations
  for each row execute function private.set_updated_at();

alter table public.external_accommodations enable row level security;

revoke all on public.external_accommodations from anon;
grant select, insert, update, delete on public.external_accommodations to authenticated;
grant all on public.external_accommodations to service_role;

create policy external_accommodations_manage_super
  on public.external_accommodations for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

create policy external_accommodations_select_mapped_ops
  on public.external_accommodations for select
  to authenticated
  using (
    private.current_admin_role() in ('property_manager', 'operations_viewer')
    and exists (
      select 1
      from public.external_accommodation_mappings m
      where m.integration_account_id = external_accommodations.integration_account_id
        and m.external_accommodation_id = external_accommodations.external_accommodation_id
        and private.has_property_access(m.property_id)
    )
  );

-- -----------------------------------------------------------------------------
-- 3. Mapping metadata & reservation-history deletion protection
-- -----------------------------------------------------------------------------
alter table public.external_accommodation_mappings
  add column if not exists disabled_at timestamptz,
  add column if not exists remapped_from_id uuid references public.external_accommodation_mappings(id) on delete set null,
  add column if not exists notes text;

create or replace function private.protect_mapped_reservation_history()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.reservations r
    where r.integration_account_id = old.integration_account_id
      and (
        r.external_accommodation_id = old.external_accommodation_id
        or r.bookable_unit_id = old.bookable_unit_id
      )
  ) then
    raise exception 'Cannot delete a mapping referenced by historical reservations. Disable or remap it instead.';
  end if;
  return old;
end;
$$;

revoke all on function private.protect_mapped_reservation_history() from public;

drop trigger if exists trg_mappings_protect_reservation_history on public.external_accommodation_mappings;
create trigger trg_mappings_protect_reservation_history
  before delete on public.external_accommodation_mappings
  for each row execute function private.protect_mapped_reservation_history();

-- -----------------------------------------------------------------------------
-- 4. Booking engine embed URL & verification timestamp on public.properties
-- -----------------------------------------------------------------------------
alter table public.properties
  add column if not exists smoobu_embed_url text,
  add column if not exists booking_verified_at timestamptz;

grant select (smoobu_embed_url) on public.properties to anon;

-- -----------------------------------------------------------------------------
-- 5. Idempotent default unconfigured Smoobu integration account row
-- -----------------------------------------------------------------------------
insert into public.integration_accounts (
  id,
  provider,
  label,
  credential_env_prefix,
  is_enabled,
  connection_status,
  booking_com_status
)
values (
  'c0000000-0000-4000-8000-000000005001',
  'smoobu',
  'Primary Smoobu Account',
  'SMOOBU',
  false,
  'not_configured',
  'not_established'
)
on conflict (provider, label) do nothing;
