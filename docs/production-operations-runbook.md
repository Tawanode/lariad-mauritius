# L'Escale Vanille Tahiti — Production Operations Runbook (Phase 6A)

> **Status:** Ready for staging & client credential onboarding. **Do NOT deploy to production or activate live Smoobu sync until explicitly approved by the client.**

## 1. System Architecture & Data Flow

```text
Visitor / Search Engine
        │
        ▼
Cloudflare Workers (`lescale-vanille-tahiti`, OpenNext + Next.js App Router)
  ├── Public SSR Routes (`/`, `/rooms`, `/properties`, `/experiences`, `/gallery`, `/about`, `/contact`, `/booking`)
  │     └── Reads ONLY published CMS data, properties, rooms, and public media from Supabase (`anon` role + RLS)
  ├── Authenticated Admin Portal (`/admin/*`)
  │     └── Session-scoped Supabase SSR client (`authenticated` role + RLS + RBAC)
  ├── Direct Booking Engine (`/booking`)
  │     └── Routes to official Smoobu hosted URL or allowlisted Smoobu iframe; honest Enquiry-Only fallback otherwise
  ├── Inbound Webhook (`POST /api/webhooks/smoobu`)
  │     └── Shared-secret check → durable minimal envelope in `webhook_events` → fetch-on-notification via HMAC API
  └── Scheduled Cron (`*/30 * * * *` → `POST /api/cron/smoobu-sync`)
        └── Constant-time `CRON_SECRET` Bearer auth → atomic fencing lock → resumable import / reconciliation

Booking.com ──► Smoobu Channel Manager (Authoritative source for reservations, availability, pricing)
                        ▲
                        │  HMAC-SHA256 Signed Read-Only API (`GET /api/me`, `/api/apartments`, `/api/reservations`)
                        ▼
              Supabase PostgreSQL (`lescale-vanille-tahiti`, ref `kfuqmoqljviicexcfmvj`)
```

---

## 2. Environment Variables & Secret Deployment Checklist

Templates:
- Local Next.js: `.env.example` → copy to `.env.local` (git-ignored)
- Local Wrangler: `.dev.vars.example` → copy to `.dev.vars` (git-ignored)

| Variable | Visibility | Purpose | Required Now? |
|---|---|---|---|
| `APP_ENV` | Public var (`wrangler.jsonc`) | `development` \| `staging` \| `production` (controls staging `noindex`) | Yes |
| `NEXT_PUBLIC_SITE_URL` | Public var | Canonical URL for metadata, `sitemap.xml`, `robots.txt` | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Dedicated Supabase project URL (`kfuqmoqljviicexcfmvj`) | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Browser-safe publishable key protected by PostgreSQL RLS | Yes |
| `SUPABASE_SECRET_KEY` | **Server-only Secret** | Used strictly by webhook ingestion, cron sync, and one-time bootstrap CLI | Before webhook/cron/bootstrap |
| `PREVIEW_SECRET` | **Server-only Secret** | Internal draft preview signature secret (≥16 chars, recommend 64-hex) | Yes |
| `CRON_SECRET` | **Server-only Secret** | Bearer auth between `worker.ts` scheduled handler and `/api/cron/smoobu-sync` | Yes |
| `SMOOBU_API_KEY` | **Server-only Secret** | Outbound Smoobu HMAC-SHA256 key (`X-API-Key`) | When client supplies |
| `SMOOBU_API_SECRET` | **Server-only Secret** | Outbound Smoobu HMAC-SHA256 signing secret | When client supplies |
| `SMOOBU_WEBHOOK_SECRET` | **Server-only Secret** | Inbound `POST /api/webhooks/smoobu` shared secret | When client configures webhook |

**Generate high-entropy internal secrets:**
```bash
openssl rand -hex 32
```

**Upload secrets to Cloudflare Workers (ONLY when authorized):**
```bash
# Staging
npx wrangler secret put SUPABASE_SECRET_KEY --env staging
npx wrangler secret put PREVIEW_SECRET --env staging
npx wrangler secret put CRON_SECRET --env staging
# (Add Smoobu secrets on staging ONLY with sandbox/approved non-production keys)

# Production
npx wrangler secret put SUPABASE_SECRET_KEY
npx wrangler secret put PREVIEW_SECRET
npx wrangler secret put CRON_SECRET
npx wrangler secret put SMOOBU_API_KEY
npx wrangler secret put SMOOBU_API_SECRET
npx wrangler secret put SMOOBU_WEBHOOK_SECRET
```

Never place secret values in `wrangler.jsonc`, `NEXT_PUBLIC_*`, Git commits, or client components.

---

## 3. First Administrator Provisioning & Auth Readiness

The database currently holds **zero** permanent `admin_users` rows after QA cleanup.

**Confirmed Owner Administrator Email:** `info@hotu-vanilla.pf` *(do NOT run bootstrap/invite until client approves and SMTP + Redirect URLs are active).*

1. Confirm the property owner can receive emails at `info@hotu-vanilla.pf`.
2. In **Supabase Auth → URL Configuration**, add Site URL and Redirect URLs for:
   - Local: `http://localhost:3000/admin/auth/callback`, `http://localhost:8787/admin/auth/callback`
   - Staging: `https://lescale-vanille-tahiti-staging.workers.dev/admin/auth/callback`
   - Production: `https://<APPROVED_CUSTOM_DOMAIN>/admin/auth/callback`
   - Also allow `/admin/reset-password` for each origin.
3. Configure custom **SMTP** in **Supabase Auth → Settings → SMTP** so invitations and password resets deliver reliably (no Worker-side SMTP credentials needed).
4. Disable public sign-ups in Supabase Auth (already enforced application-side: no public registration route exists; only invited rows in `public.admin_users` can enter `/admin`).
5. Run the idempotent one-time bootstrap script locally (never hardcode credentials; `redirectTo` is automatically set when `NEXT_PUBLIC_SITE_URL` is supplied):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://kfuqmoqljviicexcfmvj.supabase.co \
   NEXT_PUBLIC_SITE_URL=https://<APPROVED_ORIGIN> \
   SUPABASE_SECRET_KEY=<secret> \
   INITIAL_SUPER_ADMIN_EMAIL=info@hotu-vanilla.pf \
   INITIAL_SUPER_ADMIN_NAME="Property Owner" \
   npm run admin:bootstrap
   ```
6. Confirm the owner receives the invitation email, sets a strong password, and verifies MFA enrollment in Supabase Auth if enabled.
7. Last-Super-Admin lockout protection (`trg_admin_users_prevent_last_super_admin`) prevents deleting, deactivating, or demoting the final active `super_admin`.

---

## 4. Security Audit & `SECURITY DEFINER` RPC Justification

Supabase Security Advisor reports **0 errors** and exactly **8 intentional `WARN` lints** (`0029_authenticated_security_definer_function_executable`). All 3 new Phase 6A lock RPCs (`acquire_sync_lock`, `renew_sync_lock`, `release_sync_lock`) are **`SECURITY INVOKER`** with `set search_path = ''` and revoked from `public, anon`, so zero new warnings were introduced.

| RPC | Purpose | Why Safe |
|---|---|---|
| `public.publish_property(uuid)` | Atomic draft→published snapshot + audit log | Fixed `search_path = ''`, checks `admin_users.is_active`, enforces role (`super_admin` or assigned `property_manager`), revoked from `public, anon` |
| `public.set_property_lifecycle_status(uuid, text)` | Safe archive/restore/unpublish | Explicit role + property access + valid transition check, revoked from `public, anon` |
| `public.publish_room_category(uuid)` | Atomic room snapshot publication | Role + property scope + parent ownership validation, revoked from `public, anon` |
| `public.set_room_lifecycle_status(uuid, text)` | Safe room lifecycle transition | Role + property scope check, revoked from `public, anon` |
| `public.publish_cms_page(uuid, text, text, int)` | Optimistic-concurrency CMS publication + revision snapshot | Checks `can_publish`, role/property access, `expected_draft_version`, extracts & validates media UUIDs |
| `public.set_cms_page_status(uuid, text)` | Safe CMS page lifecycle change | Protects system pages from accidental deletion; checks publish permission |
| `public.restore_cms_revision_to_draft(uuid, uuid)` | Restores historical revision to **draft only** | Verifies page ownership and editor permissions; never silently overwrites published snapshot |
| `public.discard_cms_draft(uuid, text)` | Reverts unpublished draft to published state | Role + property check, revoked from `public, anon` |

**Automated live rollback proof:** Tested in Phase 6A against `kfuqmoqljviicexcfmvj` confirming authenticated non-admins and unauthorized `content_editor` callers are rejected on every privileged RPC and zero anonymous access exists on private/PII tables.

---

## 5. Guest Data Privacy, Redaction & Retention

- **Zero public guest PII:** Public routes and `anon` database role have `REVOKE ALL` on `reservations`, `reservation_notes`, `sync_runs`, `webhook_events`, `enquiries`, `admin_users`, and `activity_logs`.
- **Log/error redaction:** `sanitizeAuditMetadata()` strips `password`, `secret`, `token`, `api_key`, `authorization`, `cookie`, `email`, `phone`, `guest_name`, and `raw_payload`.
- **Minimal webhook envelopes:** `POST /api/webhooks/smoobu/[token]` stores only `{ action, user, resourceId, externalUpdatedAt }` — never raw guest payloads, and `webhook-handler.ts` never logs `request.url`, `pathname`, or `pathToken`.
- **Cloudflare observability secret protection:** `wrangler.jsonc` sets `observability.logs.invocation_logs = false` and `observability.traces.enabled = false` so Cloudflare automatic request logs/traces never record raw `/api/webhooks/smoobu/<SMOOBU_WEBHOOK_SECRET>` paths. Keep invocation logs/traces disabled whenever path-token webhooks are active.
- **CSV export safety:** `/api/admin/reservations/export` requires authentication + `reservations` module permission, respects RLS property scoping, applies `escapeCsvCell()` against formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`), sets `Cache-Control: no-store, private` + `X-Robots-Tag: noindex, nofollow`, and logs every export in `activity_logs`.
- **Retention guidance (operational policy pending client legal review):**
  - Processed `webhook_events`: retain 90 days for diagnostics; failed events retained until manually resolved.
  - `sync_runs`: retain 180 days.
  - `reservations` & `reservation_notes`: retain for legitimate operational/tax periods (do **not** auto-delete historical bookings).
  - Never store payment card data anywhere in this application.
- **Legal review note:** Before launch, have legal counsel approve the final Privacy Policy and French Polynesian / applicable data-processing wording using verified business entity details.

---

## 6. Smoobu Integration, Booking Engine & Phase 6B Decisions

- **Resumable Import:** Migration `0019` adds `import_status`, `import_date_from`, `import_date_to`, `import_next_page`, `import_total_pages`, `import_processed_count`, `import_started_at`, `import_completed_at`. Each Worker invocation processes up to `5` pages (`pageSize=50`), checkpoints after each page, renews the atomic fencing lock lease, and marks `'completed'` only when `page > totalPages`. Subsequent cron/manual runs automatically resume `'in_progress'` or `'partial_failure'` imports.
- **Stale Webhook Recovery:** Rows stuck in `'processing'` for more than 5 minutes are automatically reset to `'retry_pending'` (or `'failed'` after 3 attempts).
- **Rate Limits:** `SmoobuClient` honors bounded `Retry-After` headers (seconds or HTTP-date, capped at 5s) on HTTP `429` with fresh timestamp/nonce on every attempt.
- **CSP Compatibility for Smoobu Embed:** When enabling `smoobu_embed` mode on `/booking`, allow only `frame-src https://login.smoobu.com https://booking.smoobu.com`. Hosted-link mode (`smoobu_link`) requires no iframe CSP exception and is recommended as the mobile-safe fallback.
- **Phase 6B Decisions (Require Client / Smoobu Confirmation):**
  - Whether outbound Smoobu write operations (modifying reservations or pushing manual blocks from the custom admin) are desired and permitted by the client's API tier.
  - Whether real-time rate/availability display on custom room pages is desired vs. routing straight to Smoobu's booking widget.
  - French public URL localization strategy (e.g., `/fr/*`) with client-approved French translations.
  - Activation of Google Search Console, Bing Webmaster Tools, and privacy-conscious analytics.

---

## 7. Media Asset Checklist & `@next/next/no-img-element` Exceptions

- Legacy `secret_bay_*` filenames have already been eliminated; `public/images/` contains descriptive `lescale-vanille-*.webp` assets and Tahoe/Tahiti attraction WebPs.
- **Client Verification Needed:** Confirm photography rights and authentic representation for every attraction photo (`fautaua_waterfall.webp`, `marche_papeete.webp`, `papeete_town_marina.webp`, `pointe_venus.webp`, `tahiti_faaa_airport.webp`, `vaima_shopping.webp`) and property photo prior to production launch.
- **ESLint `@next/next/no-img-element` (33 warnings):** Because Cloudflare OpenNext uses `images: { unoptimized: true }` (no paid Cloudflare Images transform subscription enabled), `<img>` warnings inside **admin CMS editors, media library pickers, and dynamic CMS block renderers** are intentional zero-cost exceptions. Public hero/LCP images use explicit dimensions and aspect ratios to avoid CLS.

---

## 8. Cloudflare Workers Resource & Plan Assessment

- Current production/staging dry-run bundle: ~**11.2 MiB uncompressed / ~2.28 MiB gzip** with **125 static assets** (verified under Cloudflare Workers paid/standard limits; confirm exact account plan limits in Cloudflare docs before launch because the Workers Free tier has tight **10 ms CPU time per request** and smaller uncompressed limits depending on account tier).
- **Recommendation:** Use **Cloudflare Workers Paid (\$5/month)** for production SSR + OpenNext + Cron Trigger workloads to avoid CPU timeout errors during dynamic SSR and multi-page Smoobu sync runs. Do **not** upgrade without client approval.
- Public static assets are served via Workers `ASSETS` binding; authenticated `/admin/*` and `/api/*` carry `Cache-Control: no-store, private`.

---

## 9. Backup, Recovery & Rollback Plan

1. **Database Backups:** Verify the selected Supabase plan's automated backup schedule and PITR availability in **Supabase → Database → Backups**. (Do **not** assume PITR is enabled on Free/entry tiers.) Before major migrations, take a logical `pg_dump` export stored encrypted off-repo.
2. **Storage Backups:** Mirror `public-media` and `private-draft-media` buckets periodically via S3-compatible CLI or Supabase Storage API to encrypted backup storage.
3. **CMS Content Rollback:** Use `/admin/pages/[pageId]/revisions` → **Restore to Draft** → review preview → **Publish**.
4. **Worker Code Rollback:** `npx wrangler deployments list` → `npx wrangler rollback <VERSION_ID>`.
5. **Emergency Sync Shutdown:** Toggle **Pause Scheduled Sync** on `/admin/integrations` (sets `sync_enabled = false`), or temporarily clear `triggers.crons` and redeploy.
6. **Secret Rotation:** Rotate via `npx wrangler secret put <NAME>`; update Smoobu dashboard webhook secret simultaneously to avoid dropped callbacks (cron reconciliation covers any gap).
7. **Accidental Archival Recovery:** Archived properties/rooms retain all linked `reservations`, `bookable_units`, and media references — restore lifecycle status from `/admin/properties` or `/admin/rooms`.

---

## 10. Staging Environment Separation

Configured in `wrangler.jsonc`:
- **Production:** `lescale-vanille-tahiti` (`APP_ENV=production`, cron `*/30 * * * *`)
- **Staging:** `lescale-vanille-tahiti-staging` (`APP_ENV=staging`, cron `[]` disabled by default)

Staging safety guarantees:
- `proxy.ts` sets `X-Robots-Tag: noindex, nofollow` on **all** staging routes (public and admin).
- `app/robots.ts` returns `Disallow: /` (no sitemap) when `APP_ENV=staging`.
- Scheduled cron is disabled (`crons: []`) so staging never competes for production sync locks.
- **Shared-DB Warning:** Until an isolated staging Supabase project is approved, staging shares `kfuqmoqljviicexcfmvj`. Never run destructive tests, register real Smoobu webhooks, or create permanent QA fixtures against staging while connected to the production database.
- **Staging Access Protection:** Before deploying `lescale-vanille-tahiti-staging`, protect the staging hostname using **Cloudflare Zero Trust / Access** (allowlist approved client/developer emails on `/*`), with a narrowly scoped bypass rule strictly for `/api/webhooks/smoobu/*` if you later test non-production webhook deliveries.

### Cloudflare Staging Deployment Checklist (Do Not Execute Without Approval)

- [ ] Confirm approval to deploy `lescale-vanille-tahiti-staging` (`env.staging` in `wrangler.jsonc`).
- [ ] Verify Cloudflare Workers plan covers OpenNext SSR bundle (~11 MiB uncompressed / ~2.3 MiB gzip) and CPU limits.
- [ ] Upload staging secrets via `wrangler secret put <NAME> --env staging`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `PREVIEW_SECRET`, `CRON_SECRET`, `SMOOBU_API_KEY`, `SMOOBU_API_SECRET`, `SMOOBU_WEBHOOK_SECRET`.
- [ ] Confirm `observability.logs.invocation_logs` is `false` and `observability.traces.enabled` is `false` before registering any path-token webhook.
- [ ] Confirm `triggers.crons` remains `[]` on staging and `integration_accounts.sync_enabled` remains `false`.
- [ ] Protect `lescale-vanille-tahiti-staging.workers.dev` with Cloudflare Access (Zero Trust) and verify `X-Robots-Tag: noindex, nofollow` and `robots.txt` (`Disallow: /`).
- [ ] Configure Supabase Auth **Redirect URLs** (`https://lescale-vanille-tahiti-staging.workers.dev/admin/auth/callback`, `/admin/reset-password`) and custom **SMTP** provider.
- [ ] Run initial approved reservation import ONLY after written confirmation of date scope and guest-data retention authorization.
- [ ] Invite `info@hotu-vanilla.pf` via `npm run admin:bootstrap` ONLY after SMTP and live callback URL are active.
- [ ] Verify `/booking`, Smoobu hosted URLs, `/admin/units`, `/admin/integrations`, `/admin/reservations`, and `/admin/calendar` on staging before any production cutover.

---

## 11. Exact Steps to Resume Live Smoobu Integration (When Credentials Arrive)

Once the client supplies `SMOOBU_API_KEY`, `SMOOBU_API_SECRET`, `SMOOBU_WEBHOOK_SECRET`, Booking.com channel confirmation, and the approved administrator email:

1. **Provision Owner Admin:** Configure Supabase SMTP + Auth Redirect URLs, then run `npm run admin:bootstrap` with `INITIAL_SUPER_ADMIN_EMAIL=<owner-email>`.
2. **Upload Worker Secrets:**
   - Upload `SUPABASE_SECRET_KEY`, `PREVIEW_SECRET`, `CRON_SECRET`, `SMOOBU_API_KEY`, `SMOOBU_API_SECRET`, `SMOOBU_WEBHOOK_SECRET` via `npx wrangler secret put` (staging first, then production).
3. **Verify Read-Only Connection:** Sign in to `/admin/integrations` and click **Test Connection** (`GET /api/me` → `Connected & Verified`).
4. **Discover & Map Real Units:**
   - Create real physical `bookable_units` under `/admin/units`.
   - Click **Refresh Accommodations** (`GET /api/apartments`) and map each physical unit 1:1 to its external Smoobu accommodation ID under **Accommodation Mapping**.
5. **Run Bounded Resumable Initial Import:**
   - Under **Sync & Webhooks**, run **Run Bounded Import** with your chosen historical/upcoming arrival date window (resumes automatically across invocations until `Import Progress: Completed`).
6. **Configure Booking Engine Mode:**
   - Update each property under **Booking Engine** (`smoobu_link` recommended for mobile safety, or `smoobu_embed` after adding the approved `frame-src https://login.smoobu.com https://booking.smoobu.com` CSP rule).
7. **Register Webhook & Enable Scheduled Sync:**
   - Smoobu outbound webhooks do **not** support custom headers (`x-webhook-secret`) or native HMAC payload signatures. Register the path-token callback URL instead:
     `https://<PRODUCTION_DOMAIN>/api/webhooks/smoobu/<SMOOBU_WEBHOOK_SECRET>`
     for events `newReservation`, `updateReservation`, `cancelReservation`, and `deleteReservation`. Never log this URL in plain text or expose it publicly.
   - Click **Resume Scheduled Sync** (`sync_enabled = true`) to activate 30-minute Cloudflare Cron reconciliation (covers any missed webhook deliveries).
8. **Verify Booking.com Channel:** Confirm a real Booking.com test/existing booking mirrors accurately into `/admin/reservations` and `/admin/calendar` before marking Booking.com status **Channel Connection Confirmed**.
