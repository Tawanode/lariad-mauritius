import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.resolve("supabase/migrations");

function readAllMigrations() {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const combined = files
    .map((f) => `-- FILE: ${f}\n${fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8")}`)
    .join("\n\n");
  return { files, combined };
}

describe("Static Supabase SQL Migration Security Audit", () => {
  const { files, combined } = readAllMigrations();

  it("contains ordered Phase 1 migrations", () => {
    assert.ok(files.length >= 7, `Expected >= 7 migrations, found ${files.length}`);
  });

  it("never uses deprecated auth.role() or unsafe user_metadata in SQL", () => {
    const executableSql = combined
      .replace(/--.*$/gm, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");

    assert.equal(
      /auth\.role\s*\(/i.test(executableSql),
      false,
      "Found deprecated auth.role() call in migrations"
    );
    assert.equal(
      /raw_user_meta_data|user_metadata/i.test(executableSql),
      false,
      "Found unsafe user_metadata reference in SQL authorization"
    );
  });

  it("enables Row Level Security on every created public table", () => {
    const createdTables = new Set();
    const createRegex = /create\s+table\s+if\s+not\s+exists\s+public\.([a-z0-9_]+)/gi;
    let match;
    while ((match = createRegex.exec(combined)) !== null) {
      createdTables.add(match[1]);
    }
    assert.ok(createdTables.size >= 30, `Expected >= 30 tables, found ${createdTables.size}`);

    for (const table of createdTables) {
      const rlsRegex = new RegExp(
        `alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`,
        "i"
      );
      assert.equal(
        rlsRegex.test(combined),
        true,
        `Missing ENABLE ROW LEVEL SECURITY for public.${table}`
      );
    }
  });

  it("grants zero anonymous policies on private, draft, PII, and integration tables", () => {
    const privateTables = [
      "admin_roles",
      "admin_users",
      "user_property_access",
      "activity_logs",
      "bookable_units",
      "cms_sections",
      "cms_revisions",
      "content_translations",
      "enquiries",
      "integration_accounts",
      "external_accommodation_mappings",
      "reservations",
      "reservation_notes",
      "sync_runs",
      "webhook_events",
    ];

    for (const table of privateTables) {
      const anonPolicyRegex = new RegExp(
        `create\\s+policy\\s+\\w+\\s+on\\s+public\\.${table}\\s+for\\s+[\\w\\s]+to\\s+[^;]*anon`,
        "i"
      );
      assert.equal(
        anonPolicyRegex.test(combined),
        false,
        `SECURITY ERROR: Found anon policy on private table public.${table}`
      );
    }
  });

  it("enforces private-draft-media bucket isolation and MIME allowlist", () => {
    assert.match(combined, /\('private-draft-media',\s*'private-draft-media',\s*false/);
    assert.match(combined, /\('admin-exports',\s*'admin-exports',\s*false/);
    assert.match(combined, /array\['image\/jpeg',\s*'image\/png',\s*'image\/webp',\s*'image\/avif'\]/);
    assert.equal(/to\s+[^;]*anon[^;]*private-draft-media/i.test(combined), false);
  });

  it("enforces cross-property composite FK and scoped reservation uniqueness", () => {
    assert.match(
      combined,
      /foreign\s+key\s*\(room_category_id,\s*property_id\)\s*references\s+public\.room_categories\(id,\s*property_id\)/i
    );
    assert.match(
      combined,
      /unique\s*\(integration_account_id,\s*external_reservation_id\)/i
    );
    assert.match(
      combined,
      /unique\s*\(integration_account_id,\s*external_accommodation_id\)/i
    );
  });

  it("secures every SECURITY DEFINER function with empty search_path and revoked PUBLIC execute", () => {
    assert.match(combined, /set\s+search_path\s*=\s*''/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.current_admin_role\(\)\s+from\s+public/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.is_active_admin\(\)\s+from\s+public/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.has_property_access\(uuid\)\s+from\s+public/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.can_publish_content\(\)\s+from\s+public/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.can_access_storage_path\(text\)\s+from\s+public/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+private\.publish_cms_page\(uuid,\s*text\)\s+from\s+public/i);
  });

  it("includes explicit least-privilege grants and column exclusions for anon", () => {
    assert.match(combined, /grant\s+usage\s+on\s+schema\s+public\s+to\s+anon,\s*authenticated/i);
    assert.match(combined, /revoke\s+all\s+on\s+all\s+tables\s+in\s+schema\s+public\s+from\s+anon/i);
    // Verify smoobu_account_id is NOT granted to anon on properties
    const propertiesGrantMatch = combined.match(
      /grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.properties\s+to\s+anon/i
    );
    assert.ok(propertiesGrantMatch, "Missing column-level anon SELECT grant on properties");
    assert.equal(/smoobu_account_id/i.test(propertiesGrantMatch[1]), false);
    assert.equal(/archived_at/i.test(propertiesGrantMatch[1]), false);

    // Verify draft_title / draft_description are NOT granted to anon on seo_metadata
    const seoGrantMatch = combined.match(
      /grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.seo_metadata\s+to\s+anon/i
    );
    assert.ok(seoGrantMatch, "Missing column-level anon SELECT grant on seo_metadata");
    assert.equal(/draft_title|draft_description/i.test(seoGrantMatch[1]), false);

    // Verify public-media writes require publish permission
    assert.match(combined, /bucket_id\s*=\s*'public-media'\s+and\s+private\.can_publish_content\(\)/i);
  });

  it("enforces Phase 2 media source safety, published-snapshot immutability, global scope isolation, and idempotent seeding", () => {
    assert.match(combined, /chk_media_assets_source_bucket_visibility/i);
    assert.match(combined, /storage_path\s+not\s+like\s+'%\.\.%'/i);
    assert.match(combined, /private\.is_storage_object_referenced_published\s*\(/i);
    assert.match(combined, /revoke\s+insert,\s*update,\s*delete\s+on[\s\S]*public\.cms_publications/i);

    const seedPath = path.join(
      MIGRATIONS_DIR,
      "20261220001100_seed_initial_lescale_vanille_content.sql"
    );
    const seedSql = fs.readFileSync(seedPath, "utf8");
    assert.match(seedSql, /on conflict do nothing/i);
    assert.equal(/on conflict[\s\S]*do update/i.test(seedSql), false, "Seed migration must not overwrite client edits");
    assert.equal(/\b(truncate|delete\s+from)\b/i.test(seedSql), false, "Seed migration must be non-destructive");
    assert.equal(/insert\s+into\s+public\.bookable_units/i.test(seedSql), false, "Seed must not fabricate bookable_units");
  });

  it("enforces Phase 3A draft isolation, single-primary index, and transactional RPC security", () => {
    assert.match(combined, /create\s+unique\s+index\s+if\s+not\s+exists\s+uq_properties_single_primary/i);
    assert.match(combined, /alter\s+table\s+public\.property_drafts\s+enable\s+row\s+level\s+security/i);
    assert.match(combined, /alter\s+table\s+public\.room_category_drafts\s+enable\s+row\s+level\s+security/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.property_drafts\s+from\s+anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.room_category_drafts\s+from\s+anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.publish_property\(uuid\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.publish_room_category\(uuid\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.set_property_lifecycle_status\(uuid,\s*text\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.set_room_lifecycle_status\(uuid,\s*text\)\s+from\s+public,\s*anon/i);
  });

  it("enforces Phase 3B shared drafts, last super admin lockout protection, and cross-property media ownership checks", () => {
    assert.match(combined, /alter\s+table\s+public\.content_drafts\s+enable\s+row\s+level\s+security/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.content_drafts\s+from\s+anon/i);
    assert.match(combined, /private\.prevent_last_super_admin_lockout\s*\(/i);
    assert.match(combined, /private\.can_attach_published_media\s*\(/i);
    assert.match(combined, /grant\s+select\s*\(\s*published_og_title,\s*published_og_description\s*\)\s+on\s+public\.seo_metadata\s+to\s+anon/i);
  });

  it("enforces Phase 4 CMS template pages, system-page delete protection, optimistic concurrency RPCs, and idempotent seeding", () => {
    assert.match(combined, /private\.protect_system_cms_page\s*\(/i);
    assert.match(combined, /trg_cms_pages_protect_system/i);
    assert.match(combined, /private\.extract_media_ids_from_jsonb\s*\(/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.cms_sections\s+from\s+anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.cms_revisions\s+from\s+anon/i);
    assert.match(combined, /revoke\s+insert,\s*update,\s*delete\s+on\s+public\.cms_revisions\s+from\s+authenticated/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.publish_cms_page\(uuid,\s*text,\s*text,\s*integer\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.set_cms_page_status\(uuid,\s*text\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.restore_cms_revision_to_draft\(uuid,\s*uuid\)\s+from\s+public,\s*anon/i);
    assert.match(combined, /revoke\s+all\s+on\s+function\s+public\.discard_cms_draft\(uuid,\s*text\)\s+from\s+public,\s*anon/i);

    const p4SeedPath = path.join(
      MIGRATIONS_DIR,
      "20261220001600_seed_phase4_cms_sections_and_publications.sql"
    );
    const p4SeedSql = fs.readFileSync(p4SeedPath, "utf8");
    assert.match(p4SeedSql, /if\s+not\s+exists\s*\(\s*select\s+1\s+from\s+public\.cms_sections/i);
    assert.match(p4SeedSql, /if\s+not\s+exists\s*\(\s*select\s+1\s+from\s+public\.cms_publications/i);
    assert.equal(/\b(truncate|delete\s+from)\b/i.test(p4SeedSql), false, "Phase 4 seed migration must be non-destructive");
  });

  it("enforces Phase 5A Smoobu discovery table isolation, mapping history protection, and safe default account seeding", () => {
    assert.match(combined, /alter\s+table\s+public\.external_accommodations\s+enable\s+row\s+level\s+security/i);
    assert.match(combined, /revoke\s+all\s+on\s+public\.external_accommodations\s+from\s+anon/i);
    assert.match(combined, /private\.protect_mapped_reservation_history\s*\(/i);
    assert.match(combined, /trg_mappings_protect_reservation_history/i);
    assert.match(combined, /grant\s+select\s*\(\s*smoobu_embed_url\s*\)\s+on\s+public\.properties\s+to\s+anon/i);
  });

  it("enforces Phase 5B reservation statuses, webhook idempotency index, sync locks, and zero anon PII grants", () => {
    assert.match(combined, /reservations_status_check/i);
    assert.match(combined, /'deleted'/i);
    assert.match(combined, /add\s+column\s+if\s+not\s+exists\s+sync_lock_token\s+text/i);
    assert.match(combined, /add\s+column\s+if\s+not\s+exists\s+sync_enabled\s+boolean/i);
    assert.match(combined, /uq_webhook_events_account_event_key/i);
    assert.match(
      combined,
      /revoke\s+all\s+on\s+public\.reservations,\s*public\.reservation_notes,\s*public\.sync_runs,\s*public\.webhook_events\s+from\s+anon/i
    );
    assert.match(combined, /create\s+policy\s+reservations_manage_super/i);
    assert.match(combined, /create\s+policy\s+reservation_notes_update_ops/i);
  });

  it("enforces Phase 6A resumable import columns, stale webhook recovery index, and SECURITY INVOKER fencing lock RPCs", () => {
    const p6aPath = path.join(
      MIGRATIONS_DIR,
      "20261220001900_phase6a_resumable_sync_atomic_locks_and_recovery.sql"
    );
    const p6aSql = fs.readFileSync(p6aPath, "utf8");

    assert.match(p6aSql, /add\s+column\s+if\s+not\s+exists\s+import_status\s+text/i);
    assert.match(p6aSql, /add\s+column\s+if\s+not\s+exists\s+import_next_page\s+integer/i);
    assert.match(p6aSql, /add\s+column\s+if\s+not\s+exists\s+import_processed_count\s+integer/i);
    assert.match(p6aSql, /add\s+column\s+if\s+not\s+exists\s+processing_started_at\s+timestamptz/i);
    assert.match(p6aSql, /idx_webhook_events_stale_processing/i);

    assert.equal(
      /security\s+definer/i.test(p6aSql),
      false,
      "Phase 6A lock RPCs must stay SECURITY INVOKER"
    );
    assert.match(p6aSql, /create\s+or\s+replace\s+function\s+public\.acquire_sync_lock/i);
    assert.match(p6aSql, /create\s+or\s+replace\s+function\s+public\.renew_sync_lock/i);
    assert.match(p6aSql, /create\s+or\s+replace\s+function\s+public\.release_sync_lock/i);
    assert.match(p6aSql, /revoke\s+all\s+on\s+function\s+public\.acquire_sync_lock\(uuid,\s*text,\s*integer\)\s+from\s+public,\s*anon/i);
    assert.match(p6aSql, /revoke\s+all\s+on\s+function\s+public\.renew_sync_lock\(uuid,\s*text,\s*integer\)\s+from\s+public,\s*anon/i);
    assert.match(p6aSql, /revoke\s+all\s+on\s+function\s+public\.release_sync_lock\(uuid,\s*text\)\s+from\s+public,\s*anon/i);
  });
});
