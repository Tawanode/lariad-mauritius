# Smoobu Integration Architecture & Verified API Contract (Phase 5A)

> **Status:** Phase 5A infrastructure complete. Live Smoobu API connectivity remains **unverified** until client-authorized `SMOOBU_API_KEY` and `SMOOBU_API_SECRET` credentials are supplied securely.

---

## 1. Official Documentation Reviewed

- **API Reference:** https://docs.smoobu.com/
- **Support & Booking Engine Setup:** https://support.smoobu.com/

### Key Protocol Facts

- **API Origin (strict allowlist):** `https://login.smoobu.com`
- **REST API Base Path:** `https://login.smoobu.com/api`
- **Authentication Mechanism:** HMAC-SHA256 request signing (legacy single-token `Api-Key` header is **NOT** used).
- **Required Request Headers:**
  - `X-API-Key` — account API key
  - `X-Timestamp` — current UTC timestamp in ISO-8601 format (`YYYY-MM-DDTHH:MM:SSZ`), within 5 minutes of Smoobu server time
  - `X-Nonce` — unique UUID v4 generated freshly for **every** request (including retries)
  - `X-Signature` — Base64-encoded HMAC-SHA256 signature computed with `SMOOBU_API_SECRET`

### Canonical Request String (7 newline-separated lines)

```text
METHOD_UPPERCASE
PATH_WITHOUT_QUERY
SORTED_RFC3986_QUERY_STRING
X_TIMESTAMP
X_NONCE
SHA256_LOWERCASE_HEX_OF_RAW_BODY
X_API_KEY
```

- For `GET` requests (empty body), line 6 is the SHA-256 hex hash of `""`:
  `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
- Query parameters are sorted alphabetically by key (then value) and encoded per RFC 3986.
- Signing uses Web Crypto APIs (`crypto.subtle` + `crypto.randomUUID()`), compatible identically with Cloudflare Workers (`workerd`) and Node.js.

---

## 2. Verified Read-Only Endpoints Used in Phase 5A

| Purpose | Method | Endpoint | Response Notes |
|---|---|---|---|
| Connection verification (low-risk, no guest PII) | `GET` | `/api/me` | Returns authenticated account `id`, `firstName`, `lastName`, `email`, `isRealCustomer`. |
| Accommodation discovery | `GET` | `/api/apartments` | Returns list of Smoobu apartments (`id`, `name`, optional room/type metadata). |
| Single accommodation detail (available for future use) | `GET` | `/api/apartments/{apartmentId}` | Detailed metadata (timezone, currency, rooms, address). |

No external write operations (`POST`, `PUT`, `DELETE`) are enabled during Phase 5A.

---

## 3. Booking Engine Integration Modes

The public website supports three controlled booking modes per property (default: `enquiry_only`):

1. **`enquiry_only`** — Routes to `/contact?property=<slug>&room=<slug>#enquiry-form` (existing WhatsApp enquiry workflow).
2. **`smoobu_link`** — Links to the client's verified official hosted booking page (`https://login.smoobu.com/...` or `https://booking.smoobu.com/...`).
3. **`smoobu_embed`** — Renders the client's verified Smoobu booking engine iframe URL inside a responsive container on `/booking` with an accessible title and hosted fallback link.

Raw HTML/script embeds are **explicitly disallowed**. Official iframe URLs are retrieved from **Smoobu Dashboard → Configuration → Booking Engine → Embed in website** and validated against the approved origins (`login.smoobu.com`, `booking.smoobu.com`).

---

## 4. Booking.com Relationship

- Booking.com reservations are **not** fetched via a separate direct Booking.com Connectivity API.
- They flow through Smoobu's channel manager and will be ingested during **Phase 5B** with `channel_name` / `channel_id` attribution.
- Smoobu API authentication alone does **not** prove Booking.com is connected; status is tracked explicitly (`confirmed`, `client_reported_unverified`, `not_established`, `unavailable`).

---

## 5. Webhook Preparation (Deferred to Phase 5B)

- **Planned Endpoint:** `POST /api/webhooks/smoobu` (not activated in Phase 5A).
- **Registration API (Phase 5B):** `POST https://login.smoobu.com/api/users/webhooks` with `{ webhookUrl }`.
- **Events to Handle:** `newReservation`, `updateReservation`, `cancelReservation`, and supported deletion/availability notifications.
- **Security Design:**
  - Verify shared secret (`SMOOBU_WEBHOOK_SECRET`) using constant-time comparison and validate source/signature per official Smoobu webhook contract.
  - Persist raw event envelope into `public.webhook_events` (`verification_status`, `processing_status`, `event_key`, `external_resource_id`).
  - **Idempotency:** Deduplicate via `event_key` / `(external_resource_id, action, timestamp)`.
  - **Fetch-on-notification:** Treat webhook payloads strictly as triggers and re-fetch authoritative reservation state via signed `GET /api/reservations/{id}`.
  - **Replay & missed-event recovery:** Reject stale/invalid signatures; recover missed events via scheduled reconciliation.

---

## 6. Scheduled Reconciliation Preparation (Deferred to Phase 5B)

- Cloudflare Cron Trigger (`*/30 * * * *`) is defined in `wrangler.jsonc`.
- `POST /api/cron/smoobu-sync` enforces constant-time `CRON_SECRET` Bearer verification and safely returns `{ status: "skipped" }` until Phase 5B plugs in the synchronization service, concurrency lock (`sync_runs.status = 'running'`), bounded rate-limit retry, and backfill jobs.

---

## 7. Activation Checklist (When Client Supplies Credentials)

1. Store server-only secrets (never commit or prefix with `NEXT_PUBLIC_`):
   - `SMOOBU_API_KEY`
   - `SMOOBU_API_SECRET`
   - `SMOOBU_WEBHOOK_SECRET` (Phase 5B)
   - `CRON_SECRET` (minimum 16 chars)
   - For Cloudflare Workers: push via `wrangler secret put <NAME>`.
2. Sign in as Super Admin and open `/admin/integrations`.
3. Click **Test Connection** (`GET /api/me`) and confirm status transitions to `Connected & Verified`.
4. Click **Refresh Accommodations** (`GET /api/apartments`).
5. Review discovered Smoobu accommodations and explicitly map each unit to its verified local Property → Room Category → Bookable Unit.
6. Enter the official hosted booking URL and/or embed iframe URL copied from Smoobu Dashboard → Configuration → Booking Engine.
7. Verify `/booking?property=lescale-vanille` before switching `booking_mode` away from `enquiry_only`.
8. Only after client approval, proceed to **Phase 5B** (reservation sync engine, webhooks, and calendar).

---

## 8. Phase 5B Verified Reservation API Contracts

### Listing Reservations (`GET /api/reservations`)
- **Pagination:** `page` (1-indexed), `pageSize` (max `100`). Root meta returns `page_count`, `page_size`, `total_items`, `page`, `bookings[]`.
- **Supported Date Filters:** `arrivalFrom`/`arrivalTo`, `departureFrom`/`departureTo`, `created_from`/`created_to`, `modifiedFrom`/`modifiedTo`, `from`/`to` (note: prefer `modifiedFrom`/`arrivalFrom` overlapping windows rather than relying solely on legacy `from`/`to` behavior).
- **Flags:** `showCancellation=true` (include cancelled bookings), `excludeBlocked=false` (preserve blocked dates explicitly), `apartmentId`, `includeRelated`, `includePriceElements=true`.

### Single Reservation (`GET /api/reservations/{reservationId}`)
- Authoritative fetch-on-notification endpoint used by the webhook processor so incoming webhook payloads are never blindly trusted for guest PII, amounts, or dates.

### Webhook Envelope (`POST /api/webhooks/smoobu`)
- Payload shape: `{ action: "newReservation" | "updateReservation" | "cancelReservation" | "deleteReservation" | ..., user: number, data: { id: number, ... } }`.
- Endpoint stays disabled (`503`) until `SMOOBU_WEBHOOK_SECRET` is configured.
- Uses constant-time shared secret verification (`x-webhook-secret` header or `?token=`), 64 KB body cap, Zod validation, account check, durable insert into `public.webhook_events` with deterministic `event_key` deduplication, and `202 Accepted` response.
- Out-of-order protection prevents stale `updateReservation` or `newReservation` events from overwriting newer modifications or resurrecting `cancelled`/`deleted` reservations.

### Sync Lock & Reconciliation Model
- Account-scoped lock columns on `integration_accounts` (`sync_lock_token`, `sync_lock_expires_at` with 5-minute TTL) prevent overlapping initial, scheduled, and manual runs.
- Bounded Worker execution: maximum 5 paginated pages per invocation, recoverable via `sync_runs` and `webhook_events` (`received` / `pending` / `processing` / `processed` / `retry_pending` / `failed` / `ignored`).
- Scheduled Cron (`*/30 * * * *`) invokes `POST /api/cron/smoobu-sync` with `CRON_SECRET`; safely skips execution when credentials are absent or `sync_enabled = false`.



## 9. Phase 6B.2 Live API & Webhook Compatibility Findings

Verified read-only against the live Smoobu account (`1948116`, `Francky TAUATITI`) on 2026-12-20:

- **HMAC-SHA256 Authentication:** `GET /api/me` succeeded cleanly using our Web Crypto 7-line canonical signer.
- **Accommodation Discovery:** `GET /api/apartments` returns minimal `{ id, name }` items only. Enriched via `GET /api/apartments/{id}` (bounded up to 20 units) to retrieve `maxOccupancy`, `currency` (`XPF`), `timeZone` (`Pacific/Tahiti`), and `type.name` (`Holiday rental`).
- **Live Reservation Payload Differences Fixed:**
  - Modification timestamp arrives as `modifiedAt` (camelCase), not only `modified-at`.
  - Currency arrives in `priceElements[].currencyCode` (`XPF`), not always at root `currency`.
  - Modified bookings use `type: "modification of booking"` (mapped to `modified`).
  - Auto-blocked dates use `channel.name: "Blocked channel auto"` (classified as `unknown` with `status: "blocked"`).
- **Inbound Webhook Design:** Smoobu outbound webhooks do **not** support custom headers (`x-webhook-secret`) or native HMAC payload signatures. Primary callback route is `POST /api/webhooks/smoobu/<SMOOBU_WEBHOOK_SECRET>` (handled by `app/api/webhooks/smoobu/[token]/route.ts`), with constant-time comparison, per-isolate rate limiting, account ID check, minimal envelope storage, fetch-on-notification via HMAC API, and 30-minute cron reconciliation.
