-- =============================================================================
-- L'Escale Vanille — RLS & Database Constraint Security Verification Script
-- Run inside a transaction against the new Supabase project once provisioned.
-- Ends with ROLLBACK so zero test records remain in the database.
-- =============================================================================

begin;

-- Verify RLS is enabled on EVERY table in public
do $$
declare
  v_unprotected text;
begin
  select string_agg(tablename, ', ')
  into v_unprotected
  from pg_tables
  where schemaname = 'public' and rowsecurity = false;

  if v_unprotected is not null then
    raise exception 'SECURITY FAILURE: RLS disabled on tables: %', v_unprotected;
  end if;
end;
$$;

-- Create two test properties and one room category under Property A
insert into public.properties (id, slug, name, status)
values
  ('00000000-0000-0000-0000-000000000001', 'test-prop-a', 'Test Property A', 'published'),
  ('00000000-0000-0000-0000-000000000002', 'test-prop-b', 'Test Property B', 'draft');

insert into public.room_categories (id, property_id, slug, name, max_guests, status)
values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'studio', 'Studio', 2, 'published');

-- Constraint test: Reject bookable_unit referencing Property B with Room from Property A
do $$
begin
  insert into public.bookable_units (property_id, room_category_id, unit_code, unit_name)
  values ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000011', 'U1', 'Mismatched Unit');
  raise exception 'CONSTRAINT FAILURE: cross-property room/unit insert was allowed!';
exception
  when foreign_key_violation then
    raise notice 'PASS: cross-property room/unit mismatch rejected.';
end;
$$;

-- Constraint test: Reject duplicate external reservation mapping per integration account
insert into public.integration_accounts (id, provider, label)
values ('00000000-0000-0000-0000-000000000021', 'smoobu', 'test-account');

insert into public.reservations (integration_account_id, external_reservation_id, status, arrival_date, departure_date)
values ('00000000-0000-0000-0000-000000000021', 'RES-100', 'confirmed', '2027-01-10', '2027-01-12');

do $$
begin
  insert into public.reservations (integration_account_id, external_reservation_id, status, arrival_date, departure_date)
  values ('00000000-0000-0000-0000-000000000021', 'RES-100', 'confirmed', '2027-01-10', '2027-01-12');
  raise exception 'CONSTRAINT FAILURE: duplicate external reservation was allowed!';
exception
  when unique_violation then
    raise notice 'PASS: duplicate external reservation rejected.';
end;
$$;

-- RLS test: Anonymous role cannot read draft properties, reservations, enquiries, or cms_sections
set local role anon;

do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.properties where status = 'draft';
  if v_count <> 0 then
    raise exception 'RLS FAILURE: anon could read % draft properties', v_count;
  end if;

  select count(*) into v_count from public.reservations;
  if v_count <> 0 then
    raise exception 'RLS FAILURE: anon could read % reservations', v_count;
  end if;

  select count(*) into v_count from public.cms_sections;
  if v_count <> 0 then
    raise exception 'RLS FAILURE: anon could read % draft cms_sections', v_count;
  end if;

  select count(*) into v_count from public.enquiries;
  if v_count <> 0 then
    raise exception 'RLS FAILURE: anon could read % enquiries', v_count;
  end if;

  raise notice 'PASS: anon blocked from draft properties, cms_sections, reservations, and enquiries.';
end;
$$;

rollback;
