/**
 * Explicit column allowlists matching the PostgreSQL column-level `anon` grants
 * enforced in Migrations 0008 and 0010.
 *
 * NEVER use `select("*")` against tables with restricted columns
 * (`properties`, `seo_metadata`, `media_assets`).
 */

export const PUBLIC_PROPERTY_COLUMNS = [
  "id",
  "slug",
  "name",
  "legal_name",
  "licence_number",
  "status",
  "is_primary",
  "timezone",
  "currency",
  "default_locale",
  "short_description",
  "full_description",
  "address_line",
  "city",
  "region",
  "postal_code",
  "country_code",
  "latitude",
  "longitude",
  "google_maps_url",
  "google_maps_embed_url",
  "languages",
  "check_in_policy",
  "check_out_policy",
  "booking_mode",
  "smoobu_booking_url",
  "smoobu_embed_url",
  "booking_cta_label",
  "enquiry_fallback_enabled",
  "hero_media_id",
  "og_media_id",
  "published_at",
  "updated_at",
].join(",");

export const PUBLIC_MEDIA_COLUMNS = [
  "id",
  "property_id",
  "room_category_id",
  "source_type",
  "visibility",
  "storage_bucket",
  "storage_path",
  "public_url",
  "mime_type",
  "width",
  "height",
  "alt_text",
  "caption",
].join(",");

export const PUBLIC_SEO_COLUMNS = [
  "id",
  "entity_type",
  "entity_id",
  "locale",
  "published_title",
  "published_description",
  "canonical_path",
  "og_media_id",
  "noindex",
  "status",
  "updated_at",
].join(",");

export const PUBLIC_ROOM_CATEGORY_COLUMNS = [
  "id",
  "property_id",
  "slug",
  "name",
  "category_label",
  "status",
  "max_guests",
  "max_adults",
  "max_children",
  "bedroom_count",
  "bathroom_count",
  "bed_configuration",
  "size_sqm",
  "short_description",
  "full_description",
  "booking_url_override",
  "hero_media_id",
  "sort_order",
  "published_at",
  "updated_at",
].join(",");

export const PUBLIC_CONTACT_COLUMNS = [
  "id",
  "property_id",
  "contact_type",
  "label",
  "value",
  "is_primary",
  "sort_order",
].join(",");

export const PUBLIC_POLICY_COLUMNS = [
  "id",
  "property_id",
  "category_key",
  "title",
  "description",
  "icon_key",
  "sort_order",
].join(",");

export const PUBLIC_EXPERIENCE_COLUMNS = [
  "id",
  "slug",
  "title",
  "category",
  "description",
  "distance_label",
  "travel_time_label",
  "directions_url",
  "media_asset_id",
  "sort_order",
].join(",");

export const PUBLIC_GALLERY_ITEM_COLUMNS = [
  "id",
  "property_id",
  "room_category_id",
  "gallery_category_id",
  "media_asset_id",
  "caption",
  "is_featured",
  "sort_order",
].join(",");

export const PUBLIC_REVIEW_COLUMNS = [
  "id",
  "property_id",
  "title",
  "author_name",
  "source_label",
  "quote",
  "rating",
  "sort_order",
].join(",");

export const PUBLIC_FAQ_COLUMNS = [
  "id",
  "property_id",
  "page_scope",
  "question",
  "answer",
  "cta_label",
  "cta_href",
  "sort_order",
].join(",");
