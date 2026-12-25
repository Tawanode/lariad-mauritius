-- REVIEWABLE MIGRATION: Non-destructive, idempotent bilingual CMS storage,
-- existing French publication hydration, and atomic EN+FR publishing RPC.
--
-- Safety guarantees:
--   - Strictly additive & idempotent.
--   - Preserves all existing published snapshots, drafts, revision history,
--     existing French translations, and intentionally empty collections.
--   - Keeps `public.content_translations` strictly admin-only (zero anon access).
--   - `public.published_content_translations` exposes ONLY published translations.

-- 1. Extend `public.content_translations` for all DB-backed modules + translation locks
alter table public.content_translations
  add column if not exists translation_locked boolean not null default false;

alter table public.content_translations
  drop constraint if exists content_translations_entity_type_check;

alter table public.content_translations
  add constraint content_translations_entity_type_check
  check (entity_type in (
    'property',
    'room_category',
    'property_policy',
    'navigation_item',
    'cms_section',
    'faq',
    'experience',
    'seo_metadata',
    'amenity',
    'site_setting'
  ));

-- Explicit least-privilege enforcement: drafts stay admin-only, published snapshots read-only
revoke all on public.content_translations from anon;
grant select on public.published_content_translations to anon, authenticated;

-- Ensure RLS is enabled and public read policy exists on `published_content_translations`
alter table public.published_content_translations enable row level security;
drop policy if exists published_content_translations_public_read on public.published_content_translations;
create policy published_content_translations_public_read
  on public.published_content_translations
  for select
  to anon, authenticated
  using (true);

-- 2. Non-destructive hydration of existing published French CMS content into
--    `cms_sections.draft_content` (`*Fr` keys) ONLY where `*Fr` is not yet set
--    and the published French value differs from English.
--    This ensures opening, editing, and republishing an existing page NEVER
--    overwrites or loses previously approved French translations.
do $$
declare
  r_sec record;
  v_fr_sec jsonb;
  v_fr_c jsonb;
  v_draft jsonb;
  v_changed boolean;
  v_en_val text;
  v_fr_val text;
  v_items jsonb;
  v_fr_items jsonb;
  v_new_items jsonb;
  v_it jsonb;
  v_fr_it jsonb;
  v_idx integer;
  v_cta jsonb;
  v_fr_cta jsonb;
begin
  for r_sec in
    select
      s.id as section_id,
      s.page_id,
      s.draft_content,
      p.snapshot as fr_snapshot
    from public.cms_sections s
    join public.cms_publications p
      on p.page_id = s.page_id and p.locale = 'fr'
    where jsonb_typeof(p.snapshot) = 'array'
  loop
    select elem
    into v_fr_sec
    from jsonb_array_elements(r_sec.fr_snapshot) elem
    where elem->>'id' = r_sec.section_id::text
    limit 1;

    if v_fr_sec is null then
      continue;
    end if;

    v_fr_c := coalesce(v_fr_sec->'content', '{}'::jsonb);
    v_draft := coalesce(r_sec.draft_content, '{}'::jsonb);
    v_changed := false;

    -- Hydrate top-level string fields when FR differs from EN and `*Fr` is absent
    for v_en_val, v_fr_val in
      select * from (values
        ('eyebrow', 'eyebrowFr'),
        ('heading', 'headingFr'),
        ('subheading', 'subheadingFr'),
        ('breadcrumbLabel', 'breadcrumbLabelFr'),
        ('imageAlt', 'imageAltFr')
      ) as pairs(en_k, fr_k)
    loop
      if not (v_draft ? v_fr_val)
         and nullif(btrim(coalesce(v_fr_c->>v_en_val, '')), '') is not null
         and coalesce(v_fr_c->>v_en_val, '') <> coalesce(v_draft->>v_en_val, '') then
        v_draft := jsonb_set(v_draft, array[v_fr_val], to_jsonb(v_fr_c->>v_en_val), true);
        v_changed := true;
      end if;
    end loop;

    -- Hydrate CTA French labels
    for v_en_val in select unnest(array['primaryCta', 'secondaryCta']) loop
      if jsonb_typeof(v_draft->v_en_val) = 'object'
         and jsonb_typeof(v_fr_c->v_en_val) = 'object' then
        v_cta := v_draft->v_en_val;
        v_fr_cta := v_fr_c->v_en_val;
        if not (v_cta ? 'labelFr')
           and nullif(btrim(coalesce(v_fr_cta->>'label', '')), '') is not null
           and coalesce(v_fr_cta->>'label', '') <> coalesce(v_cta->>'label', '') then
          v_cta := jsonb_set(v_cta, '{labelFr}', to_jsonb(v_fr_cta->>'label'), true);
          v_draft := jsonb_set(v_draft, array[v_en_val], v_cta, true);
          v_changed := true;
        end if;
      end if;
    end loop;

    -- Hydrate repeatable item French fields by stable item ID
    if jsonb_typeof(v_draft->'items') = 'array'
       and jsonb_typeof(v_fr_c->'items') = 'array' then
      v_items := v_draft->'items';
      v_fr_items := v_fr_c->'items';
      v_new_items := '[]'::jsonb;
      for v_idx in 0 .. coalesce(jsonb_array_length(v_items), 0) - 1 loop
        v_it := v_items->v_idx;
        select fr_elem into v_fr_it
        from jsonb_array_elements(v_fr_items) fr_elem
        where fr_elem->>'id' = v_it->>'id'
        limit 1;

        if v_fr_it is not null then
          for v_en_val, v_fr_val in
            select * from (values
              ('label', 'labelFr'),
              ('title', 'titleFr'),
              ('description', 'descriptionFr'),
              ('linkLabel', 'linkLabelFr')
            ) as item_pairs(en_k, fr_k)
          loop
            if not (v_it ? v_fr_val)
               and nullif(btrim(coalesce(v_fr_it->>v_en_val, '')), '') is not null
               and coalesce(v_fr_it->>v_en_val, '') <> coalesce(v_it->>v_en_val, '') then
              v_it := jsonb_set(v_it, array[v_fr_val], to_jsonb(v_fr_it->>v_en_val), true);
              v_changed := true;
            end if;
          end loop;
        end if;
        v_new_items := v_new_items || jsonb_build_array(v_it);
      end loop;
      if v_changed then
        v_draft := jsonb_set(v_draft, '{items}', v_new_items, true);
      end if;
    end if;

    if v_changed then
      update public.cms_sections
      set draft_content = v_draft, updated_at = now()
      where id = r_sec.section_id;
    end if;
  end loop;
end;
$$;

-- 3. Genuinely atomic transactional bilingual publish RPC
--    Publishes BOTH `en` and `fr` snapshots, appends independent EN & FR
--    revisions, and promotes BOTH `en` and `fr` SEO metadata drafts inside
--    ONE PostgreSQL transaction (all-or-nothing).
create or replace function public.publish_cms_page_bilingual(
  p_page_id uuid,
  p_change_summary text default null,
  p_expected_draft_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_can_publish boolean;
  v_page public.cms_pages%rowtype;
  v_next_en_version integer;
  v_next_fr_version integer;
  v_snapshot jsonb;
  v_media_id uuid;
begin
  if v_actor is null or not private.is_active_admin() then
    raise exception 'Active administrator session required.';
  end if;

  select role, can_publish into v_role, v_can_publish
  from public.admin_users
  where id = v_actor and is_active = true;

  select * into v_page
  from public.cms_pages
  where id = p_page_id
  for update;

  if not found then
    raise exception 'CMS page not found.';
  end if;

  if v_role = 'super_admin' then
    null;
  elsif v_role = 'property_manager' then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Not authorized to publish this page.';
    end if;
  elsif v_role = 'content_editor' and v_can_publish = true then
    if v_page.property_id is null or not private.has_property_access(v_page.property_id) then
      raise exception 'Content editors may only publish assigned property pages when permitted.';
    end if;
  else
    raise exception 'Insufficient permissions to publish CMS pages.';
  end if;

  if p_expected_draft_version is not null and v_page.draft_version <> p_expected_draft_version then
    raise exception 'Optimistic concurrency conflict: expected draft v%, found v%.',
      p_expected_draft_version, v_page.draft_version;
  end if;

  -- Build clean bilingual snapshot from non-deleted visible sections
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'section_type', s.section_type,
        'variant', s.variant,
        'sort_order', s.sort_order,
        'is_visible', s.is_visible,
        'content', s.draft_content
      )
      order by s.sort_order asc, s.created_at asc
    ),
    '[]'::jsonb
  )
  into v_snapshot
  from public.cms_sections s
  where s.page_id = p_page_id
    and s.is_deleted_draft = false;

  -- Verify all referenced media assets are valid and accessible
  for v_media_id in select distinct * from private.extract_media_ids_from_jsonb(v_snapshot) loop
    if not private.can_attach_published_media(v_media_id, v_page.property_id) then
      raise exception 'Referenced media asset % is not eligible for publication.', v_media_id;
    end if;
  end loop;

  -- Permanently remove soft-deleted draft sections on publish
  delete from public.cms_sections
  where page_id = p_page_id and is_deleted_draft = true;

  -- Compute next revision versions for EN and FR independently
  select coalesce(max(version_number), 0) + 1 into v_next_en_version
  from public.cms_revisions where page_id = p_page_id and locale = 'en';

  select coalesce(max(version_number), 0) + 1 into v_next_fr_version
  from public.cms_revisions where page_id = p_page_id and locale = 'fr';

  -- Append EN & FR revisions
  insert into public.cms_revisions (page_id, locale, version_number, snapshot, change_summary, status, published_by)
  values
    (p_page_id, 'en', v_next_en_version, v_snapshot, p_change_summary, 'published', v_actor),
    (p_page_id, 'fr', v_next_fr_version, v_snapshot, p_change_summary, 'published', v_actor);

  -- Atomically upsert both EN and FR publication snapshots
  insert into public.cms_publications (page_id, locale, version_number, snapshot, published_by, published_at)
  values
    (p_page_id, 'en', v_next_en_version, v_snapshot, v_actor, now()),
    (p_page_id, 'fr', v_next_fr_version, v_snapshot, v_actor, now())
  on conflict (page_id, locale) do update set
    version_number = excluded.version_number,
    snapshot = excluded.snapshot,
    published_by = excluded.published_by,
    published_at = excluded.published_at;

  -- Promote BOTH EN and FR SEO draft metadata to published columns atomically
  update public.seo_metadata
  set
    published_title = coalesce(draft_title, published_title),
    published_description = coalesce(draft_description, published_description),
    published_og_title = coalesce(draft_og_title, published_og_title),
    published_og_description = coalesce(draft_og_description, published_og_description),
    status = 'published',
    updated_at = now()
  where entity_type = 'cms_page'
    and entity_id = p_page_id
    and locale in ('en', 'fr');

  update public.cms_pages
  set
    status = 'published',
    published_at = now(),
    has_unpublished_changes = false,
    draft_version = v_page.draft_version + 1,
    updated_at = now()
  where id = p_page_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, property_id, metadata)
  values (
    v_actor,
    'cms_page_published_bilingual',
    'cms_page',
    p_page_id,
    v_page.property_id,
    jsonb_build_object(
      'enVersion', v_next_en_version,
      'frVersion', v_next_fr_version,
      'changeSummary', p_change_summary
    )
  );

  return jsonb_build_object(
    'versionNumber', v_next_en_version,
    'frVersionNumber', v_next_fr_version,
    'draftVersion', v_page.draft_version + 1
  );
end;
$$;

revoke all on function public.publish_cms_page_bilingual(uuid, text, integer) from public, anon;
grant execute on function public.publish_cms_page_bilingual(uuid, text, integer) to authenticated;
