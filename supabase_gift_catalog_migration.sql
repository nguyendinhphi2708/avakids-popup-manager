-- ============================================================================
-- AVAKIDS POPUP PRO - BẢNG LƯU KHO QUÀ TẶNG KHUYẾN MÃI (UPSERT, KHÔNG XÓA CŨ)
-- Chạy 1 lần trong Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.gift_catalog (
  product_code text PRIMARY KEY,
  gift_name text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  sample_parent_sku text DEFAULT '',
  sample_parent_name text DEFAULT '',
  promo_title text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.gift_catalog ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'gift_catalog'
      AND policyname = 'Allow public read gift_catalog'
  ) THEN
    CREATE POLICY "Allow public read gift_catalog"
      ON public.gift_catalog
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'gift_catalog'
      AND policyname = 'Allow authenticated write gift_catalog'
  ) THEN
    CREATE POLICY "Allow authenticated write gift_catalog"
      ON public.gift_catalog
      FOR ALL
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
