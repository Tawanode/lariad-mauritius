-- Additive performance indexes for admin dashboard, reservations list, and media library ordering.
CREATE INDEX IF NOT EXISTS idx_reservations_arrival_desc
  ON public.reservations (arrival_date DESC);

CREATE INDEX IF NOT EXISTS idx_media_assets_created_desc
  ON public.media_assets (created_at DESC)
  WHERE visibility <> 'admin_export';
