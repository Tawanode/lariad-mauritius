-- =============================================================================
-- Migration 0019: Phase 6A Resumable Synchronization, Atomic Fencing Locks,
--                 and Stale Webhook Processing Recovery
-- =============================================================================
-- Purely additive migration. Preserves all existing rows and RLS policies.
-- Uses SECURITY INVOKER for lock helpers so zero new 0029 Security Advisor
-- lints are introduced; callers still obey integration_accounts RLS/grants.

-- -----------------------------------------------------------------------------
-- 1. Resumable import job state on public.integration_accounts
-- -----------------------------------------------------------------------------
alter table public.integration_accounts
  add column if not exists import_status text not null default 'idle'
    check (import_status in ('idle', 'in_progress', 'completed', 'partial_failure')),
  add column if not exists import_date_from date,
  add column if not exists import_date_to date,
  add column if not exists import_next_page integer not null default 1
    check (import_next_page >= 1),
  add column if not exists import_total_pages integer,
  add column if not exists import_processed_count integer not null default 0
    check (import_processed_count >= 0),
  add column if not exists import_started_at timestamptz,
  add column if not exists import_completed_at timestamptz;

-- -----------------------------------------------------------------------------
-- 2. Stale webhook processing timestamp and recovery index
-- -----------------------------------------------------------------------------
alter table public.webhook_events
  add column if not exists processing_started_at timestamptz;

create index if not exists idx_webhook_events_stale_processing
  on public.webhook_events(integration_account_id, processing_status, processing_started_at);

-- -----------------------------------------------------------------------------
-- 3. Atomic, ownership-aware fencing lock functions (SECURITY INVOKER)
-- -----------------------------------------------------------------------------
create or replace function public.acquire_sync_lock(
  p_account_id uuid,
  p_token text,
  p_ttl_seconds integer default 300
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ttl integer := greatest(30, least(coalesce(p_ttl_seconds, 300), 900));
begin
  if p_account_id is null or coalesce(btrim(p_token), '') = '' then
    return false;
  end if;

  update public.integration_accounts
  set
    sync_lock_token = p_token,
    sync_lock_expires_at = pg_catalog.now() + pg_catalog.make_interval(secs => v_ttl),
    last_sync_attempted_at = pg_catalog.now()
  where id = p_account_id
    and (sync_lock_token is null or sync_lock_expires_at < pg_catalog.now());

  return found;
end;
$$;

create or replace function public.renew_sync_lock(
  p_account_id uuid,
  p_token text,
  p_ttl_seconds integer default 300
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ttl integer := greatest(30, least(coalesce(p_ttl_seconds, 300), 900));
begin
  if p_account_id is null or coalesce(btrim(p_token), '') = '' then
    return false;
  end if;

  update public.integration_accounts
  set
    sync_lock_expires_at = pg_catalog.now() + pg_catalog.make_interval(secs => v_ttl)
  where id = p_account_id
    and sync_lock_token = p_token
    and sync_lock_expires_at > pg_catalog.now();

  return found;
end;
$$;

create or replace function public.release_sync_lock(
  p_account_id uuid,
  p_token text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_account_id is null or coalesce(btrim(p_token), '') = '' then
    return false;
  end if;

  update public.integration_accounts
  set
    sync_lock_token = null,
    sync_lock_expires_at = null
  where id = p_account_id
    and sync_lock_token = p_token;

  return found;
end;
$$;

revoke all on function public.acquire_sync_lock(uuid, text, integer) from public, anon;
revoke all on function public.renew_sync_lock(uuid, text, integer) from public, anon;
revoke all on function public.release_sync_lock(uuid, text) from public, anon;

grant execute on function public.acquire_sync_lock(uuid, text, integer) to authenticated, service_role;
grant execute on function public.renew_sync_lock(uuid, text, integer) to authenticated, service_role;
grant execute on function public.release_sync_lock(uuid, text) to authenticated, service_role;
