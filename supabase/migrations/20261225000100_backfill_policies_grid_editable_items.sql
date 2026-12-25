-- Non-destructive, idempotent policy ownership normalization for `policies_grid`.
--
-- Establishes `public.property_policies` as the single authoritative source of
-- truth by default (`policySource: "property"`) on uninitialized `policies_grid`
-- sections, preventing two independently editable copies from silently diverging.
--
-- Safety guarantees:
--   - ONLY touches `policies_grid` rows that do NOT already define `policySource`
--     or `items` (`NOT (draft_content ? 'policySource') AND NOT (draft_content ? 'items')`).
--   - Preserves any existing `draft_content.items` (including an intentionally empty `[]`).
--   - Never modifies `public.property_policies`, `public.cms_publications`, or `public.cms_revisions`.
--   - Safe to re-run (second execution updates 0 rows).

update public.cms_sections
set
  draft_content = jsonb_set(
    coalesce(draft_content, '{}'::jsonb),
    '{policySource}',
    '"property"'::jsonb,
    true
  ),
  updated_at = now()
where section_type = 'policies_grid'
  and not (coalesce(draft_content, '{}'::jsonb) ? 'policySource')
  and not (coalesce(draft_content, '{}'::jsonb) ? 'items');
