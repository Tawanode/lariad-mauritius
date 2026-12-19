import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Least-privileged anonymous Supabase client for public SSR reads.
 *
 * - Strictly uses the public publishable key (NEVER secret/service keys).
 * - Disables session persistence and auto-refresh (stateless Workers runtime).
 * - Uses `cache: "no-store"` so Cloudflare Workers SSR serves fresh published
 *   data until Phase 4 persistent cross-isolate cache invalidation is enabled.
 */
export function createSupabasePublicClient() {
  const { url, publishableKey } = getSupabasePublicEnv();

  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
        }),
    },
  });
}
