import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/env";

// Only public repository reads made with the sessionless RLS client can opt in.
const publishedTables = new Set([
  "amenities", "cms_pages", "cms_publications", "experiences", "faqs",
  "gallery_categories", "gallery_items", "media_assets", "navigation_items",
  "properties", "property_amenities", "property_contacts", "property_experiences",
  "property_policies", "reviews", "room_categories", "room_category_amenities",
  "seo_metadata", "site_settings", "slug_redirects",
]);

export function createSupabasePublicClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  const origin = new URL(url).origin;

  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => {
        const requestUrl = new URL(input instanceof Request ? input.url : String(input));
        const table = requestUrl.pathname.match(/^\/rest\/v1\/([a-z_]+)$/)?.[1];
        const method = init?.method ?? (input instanceof Request ? input.method : "GET");
        // This STABLE RPC returns public room-to-booking IDs only.
        const publicMapping = requestUrl.pathname === "/rest/v1/rpc/get_public_room_smoobu_mappings";
        const cacheable = method === "GET" && requestUrl.origin === origin &&
          (publicMapping || (table != null && publishedTables.has(table)));
        return fetch(input, cacheable
          ? { ...init, cache: "force-cache", next: { tags: ["public-cms"], revalidate: 3600 } }
          : { ...init, cache: "no-store" });
      },
    },
  });
}
