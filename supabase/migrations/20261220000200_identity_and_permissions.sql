-- =============================================================================
-- Migration 0002: Identity, Roles, Property Access & Immutable Audit Logs
-- =============================================================================

-- Authoritative role definitions
create table if not exists public.admin_roles (
  role text primary key,
  label text not null,
  description text not null,
  created_at timestamptz not null default now()
);

insert into public.admin_roles (role, label, description) values
  ('super_admin', 'Super Admin', 'Full access across all properties, users, integrations, and global settings.'),
  ('property_manager', 'Property Manager', 'Manage assigned properties, rooms, CMS publishing, reservations, and enquiries.'),
  ('content_editor', 'Content Editor', 'Manage permitted website pages, media, and editorial content without guest PII access.'),
  ('operations_viewer', 'Operations Viewer', 'Read-only access to reservations and operational records for assigned properties.')
on conflict (role) do nothing;

-- Administrator profiles (source of truth for RBAC — NEVER raw_user_meta_data)
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null references public.admin_roles(role) on delete restrict,
  is_active boolean not null default true,
  can_publish boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_users_role_active
  on public.admin_users(role, is_active);

create trigger trg_admin_users_updated_at
  before update on public.admin_users
  for each row execute function private.set_updated_at();

-- Prevent administrators from escalating their own role or reactivating themselves
create or replace function private.prevent_self_privilege_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and old.id = auth.uid() then
    if new.role is distinct from old.role then
      raise exception 'Administrators cannot modify or escalate their own role.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Administrators cannot modify their own active status.';
    end if;
    if new.can_publish is distinct from old.can_publish then
      raise exception 'Administrators cannot modify their own publishing permission.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_admin_users_prevent_self_escalation
  before update on public.admin_users
  for each row execute function private.prevent_self_privilege_escalation();

-- Explicit property-level access assignment for non-global admin roles
create table if not exists public.user_property_access (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.admin_users(id) on delete cascade,
  property_id uuid not null,
  granted_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (admin_user_id, property_id)
);

create index if not exists idx_user_property_access_user
  on public.user_property_access(admin_user_id);
create index if not exists idx_user_property_access_property
  on public.user_property_access(property_id);

-- Immutable activity & security audit log
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  property_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at
  on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_actor
  on public.activity_logs(actor_id, created_at desc);
create index if not exists idx_activity_logs_property
  on public.activity_logs(property_id, created_at desc)
  where property_id is not null;

-- Prevent ordinary UPDATE/DELETE mutations on audit trail records
create or replace function private.protect_activity_logs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Activity logs are append-only and cannot be modified or deleted.';
end;
$$;

create trigger trg_activity_logs_no_update
  before update on public.activity_logs
  for each row execute function private.protect_activity_logs();

create trigger trg_activity_logs_no_delete
  before delete on public.activity_logs
  for each row execute function private.protect_activity_logs();
