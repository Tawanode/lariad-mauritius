-- =============================================================================
-- Migration 0001: Extensions, Private Schema & Shared Triggers
-- L'Escale Vanille — Multi-Property Hospitality Management Platform
-- =============================================================================

create extension if not exists pgcrypto;

-- Private non-exposed schema for SECURITY DEFINER helpers and internal triggers
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
grant usage on schema private to service_role;

-- Generic updated_at trigger function
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
