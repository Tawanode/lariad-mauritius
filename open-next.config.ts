import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * OpenNext Cloudflare Workers configuration.
 *
 * Phase 4 Upgrade Note:
 * Once the R2 cache bucket and Durable Object tag cache are provisioned,
 * enable persistent ISR and tag-based invalidation here:
 *
 *   import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
 *   import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
 *   import { doShardedTagCache } from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";
 *
 *   export default defineCloudflareConfig({
 *     incrementalCache: r2IncrementalCache,
 *     queue: doQueue,
 *     tagCache: doShardedTagCache({ baseShardSize: 12 }),
 *   });
 */
export default defineCloudflareConfig({});
