# Cloudflare Caching & Revalidation Plan (Phase 4)

> **Status:** Planning document only. Zero chargeable Cloudflare resources (R2 buckets, Durable Objects, Queues) have been provisioned in Phase 1.5.

## 1. Current Phase 1.5 State

In [open-next.config.ts](file:///d:/lariad-mauritius/open-next.config.ts), `@opennextjs/cloudflare` currently runs with its default config (`defineCloudflareConfig({})`), which is sufficient for Phase 1.5 where:

- All six public pages (`/`, `/rooms`, `/experiences`, `/gallery`, `/about`, `/contact`) are backed by modular local TypeScript content files under `data/`.
- All `/admin/**` routes are explicitly `export const dynamic = "force-dynamic"` with `Cache-Control: no-store, private`.
- Zero CMS publish-triggered cross-isolate invalidation is required yet.

## 2. Minimum Cloudflare-Compatible Caching Backend for Phase 4

Once public pages begin reading published CMS snapshots (`public.cms_publications`, `public.properties`, `public.room_categories`, `public.seo_metadata`) from Supabase in Phase 4, Next.js `revalidateTag()` / `revalidatePath()` invalidation must propagate consistently across Cloudflare Workers isolates.

The minimum supported `@opennextjs/cloudflare` architecture is:

1. **R2 Incremental Cache (`NEXT_INC_CACHE_R2_BUCKET`)** — stores serialized ISR route/fetch cache payloads durably across all edge isolates.
2. **Durable Object Sharded Tag Cache (`NEXT_TAG_CACHE_DO_SHARDED`)** — provides strongly consistent tag invalidation (`revalidateTag("property:<slug>")`, `revalidateTag("cms-page:<id>")`, `revalidateTag("site-settings")`).
3. **Durable Object Queue (`NEXT_CACHE_DO_QUEUE`)** — coordinates deduplicated background revalidation when cached routes expire or are invalidated by CMS publish actions.

## 3. Target `open-next.config.ts` (Phase 4 Only)

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import { doShardedTagCache } from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  tagCache: doShardedTagCache({ baseShardSize: 12 }),
});
```

## 4. Target `wrangler.jsonc` Bindings (Phase 4 Only)

Separate staging and production R2 buckets are recommended:

- Production bucket: `lescale-vanille-inc-cache` (`NEXT_INC_CACHE_R2_BUCKET`)
- Staging bucket: `lescale-vanille-inc-cache-staging` (`NEXT_INC_CACHE_R2_BUCKET`)
- Durable Object bindings (`DOQueueHandler`, `DOShardedTagCache`) exported from `worker.ts` (re-exporting OpenNext's handlers) with SQLite-backed DO migrations.
- Do **not** provision these resources until Phase 4 approval is granted.

## 5. Cache Tag Taxonomy & Publish Flow

- `site:settings` — global branding, navigation, footer, default SEO
- `property:<slug>` — individual property detail page and policies
- `rooms:<propertyId>` — accommodation listings and room detail pages
- `cms:<pageId>:<locale>` — published `cms_publications` snapshots
- `gallery:<propertyId>` / `experiences:all` / `reviews:<propertyId>` / `faqs:<scope>`

When `private.publish_cms_page()` commits a new `cms_publications` version, the authenticated Next.js Server Action / Route Handler calls `revalidateTag(...)` only for the affected tags, preserving edge cache efficiency for untouched pages.

## 6. Cost & Approval Checklist Before Provisioning

- [ ] Confirm Cloudflare Workers Paid plan status (required for R2 overages and Durable Objects at scale; check free-tier limits first for low-traffic launch).
- [ ] Approve creation of `lescale-vanille-inc-cache` and `lescale-vanille-inc-cache-staging`.
- [ ] Confirm `NEXT_INC_CACHE_R2_BUCKET`, `NEXT_TAG_CACHE_DO_SHARDED`, and `NEXT_CACHE_DO_QUEUE` bindings in `wrangler.jsonc`.
- [ ] Verify tag invalidation end-to-end in staging before enabling in production.
