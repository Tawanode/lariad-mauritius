-- =============================================================================
-- Migration 0018: Phase 5B Centralized Reservations, Webhook Idempotency,
--                 Sync Run Metrics, Job Locking & RBAC Hardening
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Expand reservations.status to include 'deleted'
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
    and t.relname = 'reservations'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%cancelled%'
    and pg_get_constraintdef(c.oid) ilike '%blocked%';

  if v_conname is not null then
    execute format('alter table public.reservations drop constraint %I', v_conname);
  end if;
end $$;

alter table public.reservations
  add constraint reservations_status_check
  check (status in ('confirmed', 'modified', 'cancelled', 'blocked', 'deleted'));

-- -----------------------------------------------------------------------------
-- 2. Additive reservation columns
-- -----------------------------------------------------------------------------
alter table public.reservations
  add column if not exists external_reference text,
  add column if not exists source_classification text not null default 'unknown'
    check (source_classification in (
      'booking_com',
      'direct_website',
      'manual',
      'airbnb',
      'other_channel',
      'unknown'
    )),
  add column if not exists room_category_id uuid references public.room_categories(id) on delete set null,
  add column if not exists mapping_id uuid references public.external_accommodation_mappings(id) on delete set null,
  add column if not exists mapping_status text not null default 'unmapped'
    check (mapping_status in ('mapped', 'unmapped', 'mismatch')),
  add column if not exists arrival_time text,
  add column if not exists departure_time text,
  add column if not exists special_requests text,
  add column if not exists payment_status text,
  add column if not exists prepayment_amount numeric(12, 2),
  add column if not exists is_deleted_externally boolean not null default false;

create index if not exists idx_reservations_mapping_status
  on public.reservations(mapping_status, arrival_date desc);
create index if not exists idx_reservations_source_classification
  on public.reservations(source_classification, arrival_date desc);

-- -----------------------------------------------------------------------------
-- 3. Sync locking & health columns on integration_accounts
-- -----------------------------------------------------------------------------
alter table public.integration_accounts
  add column if not exists sync_enabled boolean not null default false,
  add column if not exists sync_lock_token text,
  add column if not exists sync_lock_expires_at timestamptz,
  add column if not exists last_sync_attempted_at timestamptz,
  add column if not exists last_sync_succeeded_at timestamptz,
  add column if not exists last_sync_failed_at timestamptz;

-- -----------------------------------------------------------------------------
-- 4. Detailed metrics on sync_runs
-- -----------------------------------------------------------------------------
alter table public.sync_runs
  add column if not exists records_created integer not null default 0,
  add column if not exists records_updated integer not null default 0,
  add column if not exists unmapped_count integer not null default 0,
  add column if not exists date_from date,
  add column if not exists date_to date,
  add column if not exists duration_ms integer;

-- -----------------------------------------------------------------------------
-- 5. Durable webhook processing states & deduplication key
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
    and t.relname = 'webhook_events'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%processing_status%';

  if v_conname is not null then
    execute format('alter table public.webhook_events drop constraint %I', v_conname);
  end if;
end $$;

alter table public.webhook_events
  add constraint webhook_events_processing_status_check
  check (processing_status in (
    'received',
    'pending',
    'processing',
    'processed',
    'retry_pending',
    'failed',
    'ignored'
  ));

alter table public.webhook_events
  add column if not exists retry_count integer not null default 0 check (retry_count >= 0),
  add column if not exists next_retry_at timestamptz;

create unique index if not exists uq_webhook_events_account_event_key
  on public.webhook_events(integration_account_id, event_key)
  where event_key is not null;

-- -----------------------------------------------------------------------------
-- 6. Tight Least-Privilege Grants & RLS for Authorized Super Admin Sync Writes
--    ZERO anon access; Content Editors remain strictly excluded from guest PII!
-- -----------------------------------------------------------------------------
revoke all on public.reservations, public.reservation_notes, public.sync_runs, public.webhook_events from anon;

grant insert, update on public.reservations, public.sync_runs, public.webhook_events to authenticated;

drop policy if exists reservations_manage_super on public.reservations;
create policy reservations_manage_super
  on public.reservations for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists sync_runs_manage_super on public.sync_runs;
create policy sync_runs_manage_super
  on public.sync_runs for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists webhook_events_manage_super on public.webhook_events;
create policy webhook_events_manage_super
  on public.webhook_events for all
  to authenticated
  using (private.current_admin_role() = 'super_admin')
  with check (private.current_admin_role() = 'super_admin');

drop policy if exists reservation_notes_update_ops on public.reservation_notes;
create policy reservation_notes_update_ops
  on public.reservation_notes for update
  to authenticated
  using (
    author_id = (select auth.uid())
    and (
      private.current_admin_role() = 'super_admin'
      or (
        private.current_admin_role() = 'property_manager'
        and exists (
          select 1 from public.reservations r
          where r.id = reservation_id
            and r.property_id is not null
            and private.has_property_access(r.property_id)
        )
      )
    )
  )
  with check (author_id = (select auth.uid()));
